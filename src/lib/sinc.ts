import { comoLlega, db } from './db'
import { baseDe, mezcla, type Base } from './mezcla'
import type { Datos } from './tipos'

/**
 * Pone de acuerdo este aparato con la base de datos común, a través de la API de `api/worker.ts`.
 * La común es la que manda; la de aquí es una copia para que la app funcione sin conexión.
 */
export type Conexion = { url: string; clave: string }
type Tabla = 'obras' | 'tomos' | 'sitios' | 'salas'
type Todo = Required<Datos>
const TABLAS: Tabla[] = ['obras', 'tomos', 'sitios', 'salas']
type Bases = Record<Tabla, Base>
type Fuera = Todo & { rev: number; base: string; portadas: string[] }

export class ErrorSinc extends Error { constructor(m: string, public pasajero = false) { super(m) } }

async function pide(c: Conexion, ruta: string, op: { method?: string; body?: string; crudo?: boolean } = {}, vez = 0): Promise<{ estado: number; datos: any }> {
  let r: Response
  try {
    r = await fetch(`${c.url}/api${ruta}`, { method: op.method, cache: 'no-store', body: op.body, headers: { Authorization: `Bearer ${encodeURIComponent(c.clave)}` } })
  } catch { throw new ErrorSinc('Sin conexión. Lo intento luego.', true) }
  // La primera vez de todas, la API crea sus tablas y pide que se repita
  if (r.status === 425 && vez < 3) return pide(c, ruta, op, vez + 1)
  if (r.status === 401) throw new ErrorSinc('La contraseña no es esa.')
  if (r.status === 503 && (await r.clone().json().catch(() => null))?.error === 'sin-clave') throw new ErrorSinc('Falta poner la contraseña en Cloudflare, o tiene menos de 12 letras.')
  if (r.status === 429 || r.status >= 500) throw new ErrorSinc('La base de datos no responde. Lo intento luego.', true)
  if (!r.ok) return { estado: r.status, datos: null }
  try { return { estado: r.status, datos: op.crudo ? await r.text() : await r.json() } } catch { throw new ErrorSinc('En esa dirección no está la API de Mis cómics.') }
}

const lee = async (c: Conexion) => {
  const { datos } = await pide(c, '/estado')
  if (!Number.isInteger(datos?.rev)) throw new ErrorSinc('En esa dirección no está la API de Mis cómics.')
  return datos as { rev: number; base: string }
}
export const comprueba = async (c: Conexion) => { await lee(c) }

const huella = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('')
const esImagen = (k: string, v: unknown): v is string => (k === 'portada' || k === 'panorama') && typeof v === 'string'

async function locales(): Promise<Todo> {
  return db.transaction('r', db.obras, db.tomos, db.sitios, db.salas, async () => {
    const [obras, tomos, sitios, salas] = await Promise.all([db.obras.toArray(), db.tomos.toArray(), db.sitios.toArray(), db.salas.toArray()])
    // La colección inventada se queda en este aparato
    const ej = new Set(obras.filter(o => o.ejemplo).map(o => o.id))
    return { obras: obras.filter(o => !o.ejemplo), tomos: tomos.filter(t => !ej.has(t.obraId)), sitios: sitios.filter(s => !s.ejemplo), salas: salas.filter(s => !s.ejemplo) }
  })
}

/** Cambia cada imagen por la referencia "@huella" y devuelve aparte las imágenes. */
async function separa(d: Todo) {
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
  return { d: { obras, tomos, sitios, salas: d.salas } as Todo, imagenes }
}

export type Resultado = { cambioAqui: boolean; cambioFuera: boolean }

export async function sincroniza(c: Conexion, intentos = 4): Promise<Resultado> {
  const guardado = (await db.aparato.get('base'))?.valor as { base: string; rev: number; bases: Bases } | undefined
  const ahora = await lee(c), mios = await locales()
  // Con otra base de datos (o una recién creada) no hay pasado común: se junta todo y no se borra nada
  const antes = guardado?.base === ahora.base ? guardado : undefined
  // `salas` llegó después: puede faltar en lo guardado de una versión anterior
  const bases: Bases = { obras: {}, tomos: {}, sitios: {}, salas: {}, ...antes?.bases }
  const igual = (t: Tabla) => { const b = baseDe(mios[t]), k = Object.keys(b); return k.length === Object.keys(bases[t]).length && k.every(i => b[i] === bases[t][i]) }
  if (antes?.rev === ahora.rev && TABLAS.every(igual)) return { cambioAqui: false, cambioFuera: false }

  const { datos } = await pide(c, '/coleccion')
  // Una API de antes de las habitaciones no las manda ni las guarda: se dejan como están hasta que se ponga al día
  const sabe = Array.isArray(datos?.salas), TRATA = sabe ? TABLAS : TABLAS.filter(t => t !== 'salas')
  if (!datos || !TRATA.every(t => Array.isArray(datos[t]))) throw new ErrorSinc('Lo que hay en la base de datos no se entiende. No he tocado nada.')
  const fuera = datos as Fuera, { d: aqui, imagenes } = await separa(mios), alli = new Set(fuera.portadas)
  const final: Todo = { salas: sabe ? mezcla(aqui.salas, fuera.salas, bases.salas) : mios.salas, obras: mezcla(aqui.obras, fuera.obras, bases.obras), tomos: [], sitios: mezcla(aqui.sitios, fuera.sitios, bases.sitios) }
  const vivas = new Set(final.obras.map(o => o.id)), sitios = new Set(final.sitios.map(s => s.id))
  // Si se borró una obra entera, sus tomos sueltos no pintan nada
  final.tomos = mezcla(aqui.tomos, fuera.tomos, bases.tomos).filter(t => vivas.has(t.obraId)).map(t => (t.sitioId && !sitios.has(t.sitioId) ? { ...t, sitioId: undefined } : t))

  // 1. Traer las imágenes que aquí no están, antes de tocar nada
  const usadas = new Set<string>()
  for (const t of ['obras', 'tomos'] as const) for (const x of final[t] as any[]) for (const k of ['portada', 'panorama']) if (typeof x[k] === 'string' && x[k][0] === '@') usadas.add(x[k].slice(1))
  const pedir = [...usadas].filter(h => !imagenes.has(h) && alli.has(h))
  for (let i = 0; i < pedir.length; i += 6) await Promise.all(pedir.slice(i, i + 6).map(async h => { const { datos } = await pide(c, `/portadas/${h}`, { crudo: true }); if (datos) imagenes.set(h, datos) }))

  // 2. Subir: primero las imágenes nuevas y luego las fichas que cambian, todas de una vez
  let rev = fuera.rev
  const poner = {} as Record<Tabla, unknown[]>, quitar = {} as Record<Tabla, string[]>
  for (const t of TRATA) {
    const suyas = new Map((fuera[t] as any[]).map(x => [x.id, JSON.stringify(x)])), quedan = new Set(final[t].map(x => x.id))
    poner[t] = (final[t] as any[]).filter(x => JSON.stringify(x) !== suyas.get(x.id))
    quitar[t] = [...suyas.keys()].filter(id => !quedan.has(id))
  }
  if (TRATA.some(t => poner[t].length || quitar[t].length)) {
    const subir = [...usadas].filter(h => !alli.has(h) && imagenes.has(h))
    for (let i = 0; i < subir.length; i += 4) await Promise.all(subir.slice(i, i + 4).map(async h => {
      const { estado } = await pide(c, `/portadas/${h}`, { method: 'PUT', body: imagenes.get(h)! })
      if (estado === 413) throw new ErrorSinc('Hay una portada que pesa demasiado. Ponle otra foto más pequeña.')
      if (estado >= 400) throw new ErrorSinc('No se ha podido guardar una portada. Lo intento luego.', true)
    }))
    const { estado, datos: r } = await pide(c, '/cambios', { method: 'POST', body: JSON.stringify({ rev, poner, quitar }) })
    if (estado === 409) {
      // El otro aparato ha escrito a la vez: volver a empezar con lo suyo dentro
      if (intentos > 1) return sincroniza(c, intentos - 1)
      throw new ErrorSinc('El otro aparato está guardando ahora mismo. Lo intento luego.', true)
    }
    if (!r) throw new ErrorSinc('La base de datos no ha aceptado los cambios. Lo intento luego.', true)
    rev = r.rev
  }

  // 3. Guardar aquí, sin pisar lo que se haya tocado mientras tanto
  let cambioAqui = false
  await db.transaction('rw', db.obras, db.tomos, db.sitios, db.salas, db.aparato, () => comoLlega(async () => {
    for (const t of TRATA) {
      const tabla = db[t] as any, vistos = new Map((mios[t] as any[]).map(x => [x.id, x.mod])), ahora = new Map<string, any>((await tabla.toArray()).map((x: any) => [x.id, x]))
      const quieta = (id: string) => ahora.get(id)?.mod === vistos.get(id)
      const poner = (final[t] as any[]).filter(x => (x.mod !== vistos.get(x.id) || (t === 'tomos' && x.sitioId !== ahora.get(x.id)?.sitioId)) && quieta(x.id)).map(x => { const y = { ...x }; for (const k of ['portada', 'panorama']) if (typeof y[k] === 'string' && y[k][0] === '@') { const im = imagenes.get(y[k].slice(1)); if (im) y[k] = im; else delete y[k] } return y })
      const quedan = new Set(final[t].map(x => x.id)), quitar = [...vistos.keys()].filter(id => !quedan.has(id) && quieta(id))
      if (poner.length) await tabla.bulkPut(poner)
      if (quitar.length) await tabla.bulkDelete(quitar)
      if (poner.length || quitar.length) cambioAqui = true
    }
    await db.aparato.put({ clave: 'base', valor: { base: fuera.base, rev, bases: { obras: baseDe(final.obras), tomos: baseDe(final.tomos), sitios: baseDe(final.sitios), salas: sabe ? baseDe(final.salas) : bases.salas } } })
  }))
  return { cambioAqui, cambioFuera: rev !== fuera.rev }
}
