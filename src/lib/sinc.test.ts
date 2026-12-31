import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recupera } from './copia'
import { borraObra, borraSitio, cambiaTomos, comoLlega, db } from './db'
import { mezcla } from './mezcla'
import { comprueba, sincroniza } from './sinc'

/** Un GitHub de mentira, con lo justo: archivos, árboles, commits y una rama que solo avanza. */
function github() {
  const blobs = new Map<string, string>(), arboles = new Map<string, Map<string, string>>(), commits = new Map<string, { tree: string; parents: string[] }>()
  let rama: string | undefined, n = 0
  const id = (p: string) => p + ++n
  const g = {
    privado: true, corta: false, antesDeRama: undefined as undefined | (() => Promise<void>), peticiones: 0,
    archivos: () => [...arboles.get(commits.get(rama!)!.tree)!.keys()], lee: (p: string) => blobs.get(arboles.get(commits.get(rama!)!.tree)!.get(p)!)!, commits: () => commits.size,
    fetch: async (url: string, o: any = {}) => {
      g.peticiones++
      if (g.corta) throw new TypeError('red')
      const r = url.replace('https://api.github.com/repos/yo/datos', ''), b = o.body && JSON.parse(o.body), m = o.method ?? 'GET'
      const ok = (d: any, s = 200) => new Response(typeof d === 'string' ? d : JSON.stringify(d), { status: s }), no = (s: number) => new Response('{}', { status: s })
      if (o.headers.Authorization !== 'Bearer bien') return no(401)
      if (r === '') return ok({ private: g.privado, permissions: { push: true } })
      if (r === '/git/ref/heads/main') return rama ? ok({ object: { sha: rama } }) : no(409)
      if (r.startsWith('/contents/')) { const s = id('b'), t = id('t'), c = id('c'); blobs.set(s, atob(b.content)); arboles.set(t, new Map([['LEEME.md', s]])); commits.set(c, { tree: t, parents: [] }); rama = c; return ok({}, 201) }
      if (r.startsWith('/git/commits/')) return ok({ tree: { sha: commits.get(r.slice(13))!.tree } })
      if (r.startsWith('/git/trees/')) return ok({ tree: [...arboles.get(r.slice(11).split('?')[0])!].map(([path, sha]) => ({ path, sha, type: 'blob' })) })
      if (r.startsWith('/git/blobs/')) return ok(blobs.get(r.slice(11))!)
      if (r === '/git/trees' && m === 'POST') { const t = id('t'), a = new Map(arboles.get(b.base_tree)); for (const x of b.tree) { const s = id('b'); blobs.set(s, x.content); a.set(x.path, s) } arboles.set(t, a); return ok({ sha: t }, 201) }
      if (r === '/git/commits' && m === 'POST') { const c = id('c'); commits.set(c, { tree: b.tree, parents: b.parents }); return ok({ sha: c }, 201) }
      if (r === '/git/refs/heads/main' && m === 'PATCH') { const f = g.antesDeRama; g.antesDeRama = undefined; await f?.(); if (commits.get(b.sha)!.parents[0] !== rama) return no(422); rama = b.sha; return ok({}) }
      return no(404)
    },
  }
  return g
}

const C = { repo: 'yo/datos', token: 'bien' }, T = [db.obras, db.tomos, db.sitios, db.aparato] as any[]
type Foto = any[][]
/** Dos aparatos sobre la misma base de datos de prueba: se guarda uno y se saca el otro. */
let movil: Foto, pc: Foto, g: ReturnType<typeof github>, reloj = 1000
const saca = () => Promise.all(T.map(t => t.toArray())) as Promise<Foto>
const pon = (f: Foto) => comoLlega(async () => { for (let i = 0; i < T.length; i++) { await T[i].clear(); await T[i].bulkAdd(f[i]) } })
const enMovil = async <X>(f: () => Promise<X>) => { await pon(movil); try { return await f() } finally { movil = await saca() } }
const enPc = async <X>(f: () => Promise<X>) => { await pon(pc); try { return await f() } finally { pc = await saca() } }
const obra = (id: string, x = {}) => ({ id, titulo: id, tipo: 'serie' as const, estado: 'cerrada' as const, total: 9, autores: '', editorial: '', color: '#000', creado: 1, tocado: 1, ...x })
const mios = async () => (await db.tomos.toArray()).filter(t => t.loTengo).map(t => t.id).sort()

beforeEach(() => {
  g = github(); vi.stubGlobal('fetch', g.fetch); movil = [[], [], [], []]; pc = [[], [], [], []]
  vi.spyOn(Date, 'now').mockImplementation(() => ++reloj)
})

describe('sincronizar', () => {
  it('lo del móvil llega al ordenador, con portada y caja', async () => {
    await enMovil(async () => { await db.obras.add(obra('a', { portada: 'data:foto' })); await db.sitios.add({ id: 's', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 1 }); await cambiaTomos('a', [1, 2], { loTengo: true, sitioId: 's' }); await sincroniza(C) })
    expect(g.lee('coleccion.json')).not.toContain('data:foto')
    await enPc(async () => { expect(await sincroniza(C)).toEqual({ cambioAqui: true, cambioFuera: false }); expect((await db.obras.get('a'))!.portada).toBe('data:foto'); expect((await db.tomos.get('a:2'))!.sitioId).toBe('s') })
  })
  const dosIguales = async () => { await enMovil(async () => { await db.obras.add(obra('a')); await db.sitios.add({ id: 's', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 1 }); await cambiaTomos('a', [1], { loTengo: true, sitioId: 's' }); await sincroniza(C) }); await enPc(() => sincroniza(C)) }

  it('cambios distintos en los dos sin conexión: quedan los dos', async () => {
    await dosIguales()
    await enMovil(() => cambiaTomos('a', [2], { loTengo: true })); await enPc(() => cambiaTomos('a', [3], { loTengo: true }))
    await enMovil(() => sincroniza(C)); await enPc(() => sincroniza(C)); await enMovil(() => sincroniza(C))
    expect(await enMovil(mios)).toEqual(['a:1', 'a:2', 'a:3']); expect(await enPc(mios)).toEqual(['a:1', 'a:2', 'a:3'])
  })
  it('el mismo tomo cambiado en los dos: gana el último', async () => {
    await dosIguales()
    await enMovil(() => cambiaTomos('a', [1], { comentario: 'primero' })); await enPc(() => cambiaTomos('a', [1], { comentario: 'último' }))
    await enPc(() => sincroniza(C)); await enMovil(() => sincroniza(C))
    await enMovil(async () => expect((await db.tomos.get('a:1'))!.comentario).toBe('último'))
  })
  it('borrar en uno borra en el otro y no resucita', async () => {
    await dosIguales()
    await enPc(async () => { await borraObra('a'); await sincroniza(C) })
    await enMovil(async () => { await sincroniza(C); expect(await db.obras.count()).toBe(0); expect(await db.tomos.count()).toBe(0); await sincroniza(C) })
    await enPc(async () => { await sincroniza(C); expect(await db.obras.count()).toBe(0) })
  })
  it('quitar una caja no borra cómics en el otro', async () => {
    await dosIguales()
    await enPc(async () => { await borraSitio('s'); await sincroniza(C) })
    await enMovil(async () => { await sincroniza(C); expect(await db.sitios.count()).toBe(0); const t = await db.tomos.get('a:1'); expect(t!.loTengo).toBe(true); expect(t!.sitioId).toBeUndefined() })
  })
  it('si los dos guardan a la vez no se pierde nada', async () => {
    await dosIguales()
    await enPc(() => cambiaTomos('a', [5], { loTengo: true }))
    await enMovil(async () => {
      await cambiaTomos('a', [4], { loTengo: true })
      g.antesDeRama = async () => { const yo = await saca(); await enPc(() => sincroniza(C)); await pon(yo) }
      await sincroniza(C); expect(await mios()).toEqual(['a:1', 'a:4', 'a:5'])
    })
    await enPc(async () => { await sincroniza(C); expect(await mios()).toEqual(['a:1', 'a:4', 'a:5']) })
  })
  it('lo que se toca mientras sincroniza no se pisa y sale en la siguiente', async () => {
    await dosIguales()
    await enMovil(async () => {
      await cambiaTomos('a', [2], { loTengo: true }); g.antesDeRama = () => cambiaTomos('a', [2], { comentario: 'a medias' })
      await sincroniza(C); expect((await db.tomos.get('a:2'))!.comentario).toBe('a medias'); expect((await sincroniza(C)).cambioFuera).toBe(true)
    })
  })
  it('sin cambios solo pregunta una vez y no escribe', async () => {
    await dosIguales(); const n = g.commits(); g.peticiones = 0
    await enPc(() => sincroniza(C)); expect(g.peticiones).toBe(1); expect(g.commits()).toBe(n)
  })
  it('juntar dos colecciones ya empezadas no borra ninguna', async () => {
    await enMovil(async () => { await db.obras.add(obra('a')); await sincroniza(C) })
    await enPc(async () => { await db.obras.add(obra('b')); await sincroniza(C); expect(await db.obras.count()).toBe(2) })
  })
  it('la colección de ejemplo no se sube ni se borra', async () => {
    await enMovil(async () => { await db.obras.add(obra('ej', { ejemplo: true })); await cambiaTomos('ej', [1], { loTengo: true }); await sincroniza(C); expect(g.lee('coleccion.json')).not.toContain('ej'); expect(await db.obras.count()).toBe(1); expect(await db.tomos.count()).toBe(1) })
  })
  it('recuperar una copia vacía el otro lado de lo que ya no está', async () => {
    await dosIguales()
    await enPc(async () => { await recupera({ obras: [obra('z')], tomos: [], sitios: [] }); await sincroniza(C) })
    await enMovil(async () => { await sincroniza(C); expect((await db.obras.toArray()).map(o => o.id)).toEqual(['z']) })
  })
  it('sin red avisa y no toca nada', async () => {
    await dosIguales(); g.corta = true
    await enPc(async () => { await expect(sincroniza(C)).rejects.toMatchObject({ pasajero: true }); expect(await mios()).toEqual(['a:1']) })
  })
  it('rechaza un repositorio público y una llave mala', async () => {
    g.privado = false; await expect(comprueba(C)).rejects.toThrow('público'); g.privado = true; await comprueba(C)
    await expect(comprueba({ ...C, token: 'mal' })).rejects.toThrow('llave')
  })
})

it('mezcla: borrar aquí y cambiar fuera conserva lo cambiado', () => {
  expect(mezcla([], [{ id: 'x', mod: 9 }], { x: 5 })).toEqual([{ id: 'x', mod: 9 }]); expect(mezcla([], [{ id: 'x', mod: 5 }], { x: 5 })).toEqual([])
})
