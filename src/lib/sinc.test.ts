import 'fake-indexeddb/auto'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { type D1 } from '../../api/worker'
import { recupera } from './copia'
import { borraObra, borraSitio, cambiaTomos, comoLlega, db, decora } from './db'
import { direccion } from './enchufe'
import { mezcla } from './mezcla'
import { comprueba, sincroniza } from './sinc'

/** La API de verdad (api/worker.ts) sobre un SQLite en memoria que hace de D1. */
function nube() {
  const sql = new DatabaseSync(':memory:')
  const una = (q: string, v: any[] = []): any => ({ bind: (...x: any[]) => una(q, x), first: async () => sql.prepare(q).get(...v) ?? null, all: async () => ({ results: sql.prepare(q).all(...v) }), run: async () => sql.prepare(q).run(...v), ya: () => ({ results: /^\s*SELECT/i.test(q) ? sql.prepare(q).all(...v) : (sql.prepare(q).run(...v), []) }) })
  const DB: D1 = { prepare: q => una(q), batch: async l => { sql.exec('BEGIN'); try { const r = l.map((s: any) => s.ya()); sql.exec('COMMIT'); return r } catch (e) { sql.exec('ROLLBACK'); throw e } } }
  const g = {
    CLAVE: 'una clave con eñe' as string | undefined, corta: false, antesDeEscribir: undefined as undefined | (() => Promise<unknown>), peticiones: 0, sql,
    lee: (t: string) => { try { return sql.prepare(`SELECT * FROM ${t}`).all() as any[] } catch { return [] } }, rev: () => (g.lee('estado')[0]?.rev ?? 0) as number,
    fetch: async (url: string, o: any = {}) => {
      g.peticiones++
      if (g.corta) throw new TypeError('red')
      if (url.endsWith('/cambios')) { const f = g.antesDeEscribir; g.antesDeEscribir = undefined; await f?.() }
      return worker.fetch(new Request(url, o), { DB, CLAVE: g.CLAVE })
    },
  }
  return g
}

const C = { url: 'https://api.prueba', clave: 'una clave con eñe' }, T = [db.obras, db.tomos, db.sitios, db.aparato, db.salas] as any[]
type Foto = any[][]
/** Dos aparatos sobre la misma base de datos de prueba: se guarda uno y se saca el otro. */
let movil: Foto, pc: Foto, g: ReturnType<typeof nube>, reloj = 1000
const saca = () => Promise.all(T.map(t => t.toArray())) as Promise<Foto>
const pon = (f: Foto) => comoLlega(async () => { for (let i = 0; i < T.length; i++) { await T[i].clear(); await T[i].bulkAdd(f[i]) } })
const enMovil = async <X>(f: () => Promise<X>) => { await pon(movil); try { return await f() } finally { movil = await saca() } }
const enPc = async <X>(f: () => Promise<X>) => { await pon(pc); try { return await f() } finally { pc = await saca() } }
const obra = (id: string, x = {}) => ({ id, titulo: id, tipo: 'serie' as const, estado: 'cerrada' as const, total: 9, autores: '', editorial: '', color: '#000', creado: 1, tocado: 1, ...x })
const mios = async () => (await db.tomos.toArray()).filter(t => t.loTengo).map(t => t.id).sort()

beforeEach(() => {
  g = nube(); vi.stubGlobal('fetch', g.fetch); movil = [[], [], [], [], []]; pc = [[], [], [], [], []]
  vi.spyOn(Date, 'now').mockImplementation(() => ++reloj)
})

describe('sincronizar', () => {
  it('lo del móvil llega al ordenador, con portada y caja', async () => {
    await enMovil(async () => { await db.obras.add(obra('a', { portada: 'data:image/webp;base64,foto' })); await db.sitios.add({ id: 's', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 1 }); await cambiaTomos('a', [1, 2], { loTengo: true, sitioId: 's' }); await sincroniza(C) })
    expect(JSON.stringify(g.lee('obras'))).not.toContain('data:'); expect(g.lee('portadas')).toHaveLength(1); expect(g.lee('tomos')[0]).toMatchObject({ obra_id: 'a', lo_tengo: 1, sitio_id: 's' })
    await enPc(async () => { expect(await sincroniza(C)).toEqual({ cambioAqui: true, cambioFuera: false }); expect((await db.obras.get('a'))!.portada).toBe('data:image/webp;base64,foto'); expect((await db.tomos.get('a:2'))!.sitioId).toBe('s') })
  })
  const dosIguales = async () => { await enMovil(async () => { await db.obras.add(obra('a')); await db.sitios.add({ id: 's', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 1 }); await cambiaTomos('a', [1], { loTengo: true, sitioId: 's' }); await sincroniza(C) }); await enPc(() => sincroniza(C)) }

  it('cambios distintos en los dos sin conexión: quedan los dos', async () => {
    await dosIguales()
    await enMovil(() => cambiaTomos('a', [2], { loTengo: true })); await enPc(() => cambiaTomos('a', [3], { loTengo: true }))
    await enMovil(() => sincroniza(C)); await enPc(() => sincroniza(C)); await enMovil(() => sincroniza(C))
    expect(await enMovil(mios)).toEqual(['a:1', 'a:2', 'a:3']); expect(await enPc(mios)).toEqual(['a:1', 'a:2', 'a:3'])
  })
  it('el encuadre de los lomos viaja, y quitarlo también', async () => {
    const encuadre = { x: 0.4, y: 0.3, zoom: 2, forma: 1.5 }
    await dosIguales(); await enMovil(async () => { await db.obras.update('a', { encuadre }); await sincroniza(C) })
    await enPc(async () => { await sincroniza(C); const o = await db.obras.get('a'); expect(o).toMatchObject({ titulo: 'a', encuadre }); await db.obras.update('a', { encuadre: undefined }); await sincroniza(C) })
    await enMovil(async () => { await sincroniza(C); expect((await db.obras.get('a'))!.encuadre).toBeUndefined() })
  })
  it('la decoración de una habitación viaja, la del ejemplo no', async () => {
    await dosIguales(); await enMovil(async () => { await decora('', { pared: 'rosa', rincones: [{ tras: 's', suelo: 'gato' }] }); await db.salas.add({ id: 'ej:salón', ejemplo: true }); await sincroniza(C) })
    expect(g.lee('salas')).toHaveLength(1)
    await enPc(async () => { await sincroniza(C); expect(await db.salas.toArray()).toMatchObject([{ id: 'sala:', pared: 'rosa', rincones: [{ tras: 's', suelo: 'gato' }] }]); await decora('', { techo: 'focos' }); await sincroniza(C) })
    await enMovil(async () => { await sincroniza(C); expect(await db.salas.get('sala:')).toMatchObject({ pared: 'rosa', techo: 'focos' }); expect(await sincroniza(C)).toEqual({ cambioAqui: false, cambioFuera: false }) })
  })
  it('la base de datos de antes de las habitaciones se pone al día sola y no pierde nada', async () => {
    await dosIguales(); g.sql.exec('DROP TABLE salas')
    // Lo que quedó apuntado en el aparato tampoco las nombra
    await enMovil(async () => { const b = (await db.aparato.get('base'))!; delete b.valor.bases.salas; await db.aparato.put(b); await decora('', { pared: 'rosa' }); await sincroniza(C); expect(await mios()).toEqual(['a:1']); expect(await db.sitios.count()).toBe(1) })
    await enPc(async () => { await sincroniza(C); expect(await db.salas.count()).toBe(1); expect(await mios()).toEqual(['a:1']) })
  })
  it('con una API de antes, la decoración espera aquí sin estorbar; y una app de antes no la borra', async () => {
    await dosIguales()
    const ahora = g.fetch, vieja = async (url: string, o: any = {}) => { const r = await ahora(url, o.body && url.endsWith('/cambios') ? { ...o, body: JSON.stringify({ ...JSON.parse(o.body), poner: { ...JSON.parse(o.body).poner, salas: undefined }, quitar: { ...JSON.parse(o.body).quitar, salas: undefined } }) } : o); if (!url.endsWith('/coleccion') || !r.ok) return r; const j = await r.json() as any; delete j.salas; return new Response(JSON.stringify(j)) }
    vi.stubGlobal('fetch', vieja)
    await enMovil(async () => { await decora('', { pared: 'rosa' }); await cambiaTomos('a', [2], { loTengo: true }); await sincroniza(C); expect(await db.salas.count()).toBe(1); expect(await mios()).toEqual(['a:1', 'a:2']) })
    expect(g.lee('salas')).toHaveLength(0)
    vi.stubGlobal('fetch', ahora); await enMovil(() => sincroniza(C)); expect(g.lee('salas')).toHaveLength(1)
    vi.stubGlobal('fetch', vieja); await enPc(async () => { await cambiaTomos('a', [3], { loTengo: true }); await sincroniza(C) }); expect(g.lee('salas')).toHaveLength(1)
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
      g.antesDeEscribir = async () => { const yo = await saca(); await enPc(() => sincroniza(C)); await pon(yo) }
      await sincroniza(C); expect(await mios()).toEqual(['a:1', 'a:4', 'a:5'])
    })
    await enPc(async () => { await sincroniza(C); expect(await mios()).toEqual(['a:1', 'a:4', 'a:5']) })
  })
  it('lo que se toca mientras sincroniza no se pisa y sale en la siguiente', async () => {
    await dosIguales()
    await enMovil(async () => {
      await cambiaTomos('a', [2], { loTengo: true }); g.antesDeEscribir = () => cambiaTomos('a', [2], { comentario: 'a medias' })
      await sincroniza(C); expect((await db.tomos.get('a:2'))!.comentario).toBe('a medias'); expect((await sincroniza(C)).cambioFuera).toBe(true)
    })
  })
  it('sin cambios solo pregunta una vez y no escribe', async () => {
    await dosIguales(); const n = g.rev(); g.peticiones = 0
    await enPc(() => sincroniza(C)); expect(g.peticiones).toBe(1); expect(g.rev()).toBe(n)
  })
  it('juntar dos colecciones ya empezadas no borra ninguna', async () => {
    await enMovil(async () => { await db.obras.add(obra('a')); await sincroniza(C) })
    await enPc(async () => { await db.obras.add(obra('b')); await sincroniza(C); expect(await db.obras.count()).toBe(2) })
  })
  it('la colección de ejemplo no se sube ni se borra', async () => {
    await enMovil(async () => { await db.obras.add(obra('ej', { ejemplo: true })); await cambiaTomos('ej', [1], { loTengo: true }); await sincroniza(C); expect(g.lee('obras')).toEqual([]); expect(await db.obras.count()).toBe(1); expect(await db.tomos.count()).toBe(1) })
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
  it('una base de datos nueva se llena; no vacía el aparato', async () => {
    await dosIguales(); g = nube(); vi.stubGlobal('fetch', g.fetch)
    await enPc(async () => { await sincroniza(C); expect(await mios()).toEqual(['a:1']) }); expect(g.lee('tomos')).toHaveLength(1)
  })
  it('quien va atrasado no puede escribir y no entra nada suyo', async () => {
    await dosIguales(); const n = g.rev(), h = { Authorization: `Bearer ${encodeURIComponent(C.clave)}` }
    const r = await g.fetch(C.url + '/api/cambios', { method: 'POST', headers: h, body: JSON.stringify({ rev: n - 1, poner: { obras: [{ id: 'mal' }], tomos: [], sitios: [] }, quitar: { obras: ['a'], tomos: [], sitios: [] } }) })
    expect(r.status).toBe(409); expect(g.rev()).toBe(n); expect(g.lee('obras').map(o => o.id)).toEqual(['a'])
    expect((await g.fetch(C.url + '/api/cambios', { method: 'POST', headers: h, body: '{"rev":1}' })).status).toBe(400)
  })
  it('las portadas que ya no usa nadie se borran', async () => {
    await enMovil(async () => { await db.obras.add(obra('a', { portada: 'data:image/webp;base64,una' })); await sincroniza(C); g.sql.exec('UPDATE portadas SET creado = -90000000'); await db.obras.update('a', { portada: 'data:image/webp;base64,dos' }); await sincroniza(C) })
    expect(g.lee('portadas').map(p => p.imagen)).toEqual(['data:image/webp;base64,dos'])
  })
  it('aguanta una colección grande', async () => {
    await enMovil(async () => { await db.obras.add(obra('a')); await cambiaTomos('a', Array.from({ length: 2500 }, (_, i) => i + 1), { loTengo: true }); await sincroniza(C) }); expect(g.lee('tomos')).toHaveLength(2500)
  })
  it('sin la contraseña no se ve nada, ni si nadie la ha puesto', async () => {
    await comprueba(C); await expect(comprueba({ ...C, clave: 'otra' })).rejects.toThrow('contraseña no es esa')
    for (const r of ['estado', 'coleccion', 'portadas/' + '0'.repeat(32)]) expect((await g.fetch(`${C.url}/api/${r}`)).status).toBe(401)
    for (const x of [undefined, '', 'corta']) { g.CLAVE = x; await expect(comprueba({ ...C, clave: x ?? '' })).rejects.toThrow('Cloudflare') }
  })
  it('la dirección vale escrita de cualquier manera', () => {
    for (const x of ['mis-comics.yo.workers.dev', ' https://mis-comics.yo.workers.dev/#/ajustes ', 'http://mis-comics.yo.workers.dev/']) expect(direccion(x)).toBe('https://mis-comics.yo.workers.dev')
    expect(() => direccion('')).toThrow('dirección')
  })
})

it('mezcla: borrar aquí y cambiar fuera conserva lo cambiado', () => {
  expect(mezcla([], [{ id: 'x', mod: 9 }], { x: 5 })).toEqual([{ id: 'x', mod: 9 }]); expect(mezcla([], [{ id: 'x', mod: 5 }], { x: 5 })).toEqual([])
})
