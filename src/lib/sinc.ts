import { comoLlega, db } from './db'
import { baseDe, mezcla, type Base } from './mezcla'
import type { Datos } from './tipos'

/**
 * Sincroniza usando un repositorio PRIVADO de GitHub del usuario como almacén gratuito.
 * coleccion.json lleva las fichas; las imágenes van aparte, una por archivo, con su huella como nombre.
 */
export type Conexion = { repo: string; token: string }
type Tabla = 'obras' | 'tomos' | 'sitios'
const TABLAS: Tabla[] = ['obras', 'tomos', 'sitios']
type Bases = Record<Tabla, Base>
const API = 'https://api.github.com', RAMA = 'main', ARCHIVO = 'coleccion.json', LOTE = 3_000_000

export class ErrorSinc extends Error { constructor(m: string, public pasajero = false) { super(m) } }

async function gh(c: Conexion, ruta: string, op: { method?: string; body?: unknown; crudo?: boolean } = {}): Promise<{ estado: number; datos: any }> {
  let r: Response
  try {
    r = await fetch(`${API}/repos/${c.repo}${ruta}`, {
      method: op.method, cache: 'no-store', body: op.body ? JSON.stringify(op.body) : undefined,
      headers: { Authorization: `Bearer ${c.token}`, Accept: op.crudo ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    })
  } catch { throw new ErrorSinc('Sin conexión. Lo intento luego.', true) }
  if (r.status === 401) throw new ErrorSinc('GitHub no acepta la llave. Puede que haya caducado: crea otra y pégala.')
  if (r.status === 429 || (r.status === 403 && (r.headers.get('retry-after') || r.headers.get('x-ratelimit-remaining') === '0'))) throw new ErrorSinc('GitHub pide una pausa. Lo intento luego.', true)
  if (r.status === 403) throw new ErrorSinc('La llave no puede escribir en ese repositorio. Revisa que tenga permiso de «Contents: Read and write».')
  if (r.status >= 500) throw new ErrorSinc('GitHub no responde. Lo intento luego.', true)
  return { estado: r.status, datos: r.ok ? (op.crudo ? await r.text() : await r.json()) : null }
}

export async function comprueba(c: Conexion) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) throw new ErrorSinc('Escribe el repositorio así: usuario/nombre')
  const { estado, datos } = await gh(c, '')
  if (estado === 404) throw new ErrorSinc('No encuentro ese repositorio. Comprueba el nombre y que la llave tenga acceso a él.')
  if (!datos) throw new ErrorSinc('GitHub no ha dejado abrir ese repositorio.')
  // Nunca guardar la colección a la vista de todos
  if (!datos.private) throw new ErrorSinc('Ese repositorio es público y cualquiera vería tu colección. Usa uno privado.')
  if (datos.permissions && !datos.permissions.push) throw new ErrorSinc('La llave no puede escribir en ese repositorio. Revisa que tenga permiso de «Contents: Read and write».')
}

const huella = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('')
const esImagen = (k: string, v: unknown): v is string => (k === 'portada' || k === 'panorama') && typeof v === 'string'

async function locales(): Promise<Datos> {
  return db.transaction('r', db.obras, db.tomos, db.sitios, async () => {
    const [obras, tomos, sitios] = await Promise.all([db.obras.toArray(), db.tomos.toArray(), db.sitios.toArray()])
    // La colección inventada se queda en este aparato
    const ej = new Set(obras.filter(o => o.ejemplo).map(o => o.id))
    return { obras: obras.filter(o => !o.ejemplo), tomos: tomos.filter(t => !ej.has(t.obraId)), sitios: sitios.filter(s => !s.ejemplo) }
  })
}

/** Cambia cada imagen por la referencia "@huella" y devuelve aparte las imágenes. */
async function separa(d: Datos) {
  const imagenes = new Map<string, string>(), vistas = new Map<string, string>()
  const una = async (x: any) => {
    const y = { ...x }
    for (const k of Object.keys(y)) if (esImagen(k, y[k]) && y[k].startsWith('data:')) {
      let h = vistas.get(y[k])
      if (!h) { h = await huella(y[k]); vistas.set(y[k], h); imagenes.set(h, y[k]) }
      y[k] = '@' + h
    }
    return y
  }
  const [obras, tomos, sitios] = await Promise.all([Promise.all(d.obras.map(una)), Promise.all(d.tomos.map(una)), Promise.all(d.sitios.map(una))])
  return { d: { obras, tomos, sitios } as Datos, imagenes }
}

const orden = (d: Datos) => JSON.stringify({ app: 'mis-comics', version: 1, ...Object.fromEntries(TABLAS.map(t => [t, [...(d[t] as any[])].sort((a, b) => (a.id < b.id ? -1 : 1))])) })

async function lee(c: Conexion) {
  let ref = await gh(c, `/git/ref/heads/${RAMA}`)
  if (ref.estado === 404 || ref.estado === 409) {
    // Repositorio recién creado, sin nada dentro
    await gh(c, '/contents/LEEME.md', { method: 'PUT', body: { message: 'Empezar', branch: RAMA, content: btoa('Datos de la app Mis comics. No los cambies a mano.\n') } })
    ref = await gh(c, `/git/ref/heads/${RAMA}`)
    if (!ref.datos) throw new ErrorSinc('No he podido preparar el repositorio. Créalo vacío y vuelve a probar.')
  }
  return ref.datos.object.sha as string
}

async function abre(c: Conexion, commit: string) {
  const { datos: co } = await gh(c, `/git/commits/${commit}`)
  const { datos: ar } = await gh(c, `/git/trees/${co.tree.sha}?recursive=1`)
  const archivos = new Map<string, string>(ar.tree.filter((x: any) => x.type === 'blob').map((x: any) => [x.path, x.sha]))
  let d: Datos = { obras: [], tomos: [], sitios: [] }
  if (archivos.has(ARCHIVO)) {
    const { datos } = await gh(c, `/git/blobs/${archivos.get(ARCHIVO)}`, { crudo: true })
    let j: any
    try { j = JSON.parse(datos) } catch { j = null }
    if (j?.app !== 'mis-comics' || !TABLAS.every(t => Array.isArray(j[t]))) throw new ErrorSinc('Los datos guardados en GitHub no se entienden. No he tocado nada.')
    if (j.version !== 1) throw new ErrorSinc('El otro aparato tiene una versión más nueva de la app. Actualiza esta.')
    d = { obras: j.obras, tomos: j.tomos, sitios: j.sitios }
  }
  return { arbol: co.tree.sha as string, archivos, d }
}

export type Resultado = { cambioAqui: boolean; cambioFuera: boolean }

export async function sincroniza(c: Conexion, intentos = 4): Promise<Resultado> {
  const guardado = (await db.aparato.get('base'))?.valor as { repo: string; commit: string; bases: Bases } | undefined
  const antes = guardado?.repo === c.repo ? guardado : undefined
  const bases: Bases = antes?.bases ?? { obras: {}, tomos: {}, sitios: {} }
  const commit = await lee(c), mios = await locales()
  const igual = (t: Tabla) => { const b = baseDe(mios[t]), k = Object.keys(b); return k.length === Object.keys(bases[t]).length && k.every(i => b[i] === bases[t][i]) }
  if (antes?.commit === commit && TABLAS.every(igual)) return { cambioAqui: false, cambioFuera: false }

  const fuera = await abre(c, commit), { d: aqui, imagenes } = await separa(mios)
  const final: Datos = { obras: mezcla(aqui.obras, fuera.d.obras, bases.obras), tomos: [], sitios: mezcla(aqui.sitios, fuera.d.sitios, bases.sitios) }
  const vivas = new Set(final.obras.map(o => o.id)), sitios = new Set(final.sitios.map(s => s.id))
  // Si se borró una obra entera, sus tomos sueltos no pintan nada
  final.tomos = mezcla(aqui.tomos, fuera.d.tomos, bases.tomos).filter(t => vivas.has(t.obraId)).map(t => (t.sitioId && !sitios.has(t.sitioId) ? { ...t, sitioId: undefined } : t))

  // 1. Traer las imágenes que aquí no están, antes de tocar nada
  const usadas = new Set<string>()
  for (const t of ['obras', 'tomos'] as const) for (const x of final[t] as any[]) for (const k of ['portada', 'panorama']) if (typeof x[k] === 'string' && x[k][0] === '@') usadas.add(x[k].slice(1))
  const pedir = [...usadas].filter(h => !imagenes.has(h) && fuera.archivos.has(`portadas/${h}.txt`))
  for (let i = 0; i < pedir.length; i += 6) await Promise.all(pedir.slice(i, i + 6).map(async h => { const { datos } = await gh(c, `/git/blobs/${fuera.archivos.get(`portadas/${h}.txt`)}`, { crudo: true }); if (datos) imagenes.set(h, datos) }))

  // 2. Subir en un solo paso: o entra todo o no entra nada
  let nuevo = commit
  const texto = orden(final)
  if (texto !== orden(fuera.d) || !fuera.archivos.has(ARCHIVO)) {
    let arbol = fuera.arbol, lote: any[] = [], peso = 0
    const suelta = async () => { if (!lote.length) return; const { datos } = await gh(c, '/git/trees', { method: 'POST', body: { base_tree: arbol, tree: lote } }); if (!datos) throw new ErrorSinc('GitHub no ha aceptado los datos. Lo intento luego.', true); arbol = datos.sha; lote = []; peso = 0 }
    const mete = async (path: string, content: string) => { if (peso + content.length > LOTE) await suelta(); lote.push({ path, mode: '100644', type: 'blob', content }); peso += content.length }
    for (const h of usadas) if (!fuera.archivos.has(`portadas/${h}.txt`) && imagenes.has(h)) await mete(`portadas/${h}.txt`, imagenes.get(h)!)
    await mete(ARCHIVO, texto)
    await suelta()
    const { datos: co } = await gh(c, '/git/commits', { method: 'POST', body: { message: 'Sincronizar', tree: arbol, parents: [commit] } })
    if (!co) throw new ErrorSinc('GitHub no ha aceptado los datos. Lo intento luego.', true)
    const { estado } = await gh(c, `/git/refs/heads/${RAMA}`, { method: 'PATCH', body: { sha: co.sha, force: false } })
    if (estado >= 400) {
      // El otro aparato ha escrito a la vez: volver a empezar con lo suyo dentro
      if (intentos > 1) return sincroniza(c, intentos - 1)
      throw new ErrorSinc('El otro aparato está guardando ahora mismo. Lo intento luego.', true)
    }
    nuevo = co.sha
  }

  // 3. Guardar aquí, sin pisar lo que se haya tocado mientras tanto
  let cambioAqui = false
  await db.transaction('rw', db.obras, db.tomos, db.sitios, db.aparato, () => comoLlega(async () => {
    for (const t of TABLAS) {
      const tabla = db[t] as any, vistos = new Map((mios[t] as any[]).map(x => [x.id, x.mod])), ahora = new Map<string, any>((await tabla.toArray()).map((x: any) => [x.id, x]))
      const quieta = (id: string) => ahora.get(id)?.mod === vistos.get(id)
      const poner = (final[t] as any[]).filter(x => (x.mod !== vistos.get(x.id) || (t === 'tomos' && x.sitioId !== ahora.get(x.id)?.sitioId)) && quieta(x.id)).map(x => { const y = { ...x }; for (const k of ['portada', 'panorama']) if (typeof y[k] === 'string' && y[k][0] === '@') { const im = imagenes.get(y[k].slice(1)); if (im) y[k] = im; else delete y[k] } return y })
      const quedan = new Set(final[t].map(x => x.id)), quitar = [...vistos.keys()].filter(id => !quedan.has(id) && quieta(id))
      if (poner.length) await tabla.bulkPut(poner)
      if (quitar.length) await tabla.bulkDelete(quitar)
      if (poner.length || quitar.length) cambioAqui = true
    }
    await db.aparato.put({ clave: 'base', valor: { repo: c.repo, commit: nuevo, bases: { obras: baseDe(final.obras), tomos: baseDe(final.tomos), sitios: baseDe(final.sitios) } } })
  }))
  return { cambioAqui, cambioFuera: nuevo !== commit }
}
