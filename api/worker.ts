/**
 * API de Mis cómics. Una base de datos SQL (D1) común a todos los aparatos.
 *
 *   GET  /api/estado        en qué revisión va la base de datos
 *   GET  /api/coleccion     todo lo guardado
 *   POST /api/cambios       { rev, poner, quitar }: entra todo o nada, y solo si nadie ha escrito desde `rev`
 *   GET  /api/portadas/:h   una imagen
 *   PUT  /api/portadas/:h   guardar una imagen
 */
type Sentencia = { bind(...v: unknown[]): Sentencia; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export type D1 = { prepare(sql: string): Sentencia; batch(s: Sentencia[]): Promise<{ results: any[] }[]> }
export type Entorno = { DB: D1; CLAVE?: string }

const TABLAS = ['obras', 'tomos', 'sitios', 'salas'] as const
const TOPE = 1_900_000, TROZO = 1000, MINIMO = 12

// Cada ficha es su JSON; las columnas calculadas están para poder consultarla con SQL normal.
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS estado (uno INTEGER PRIMARY KEY CHECK (uno = 1), rev INTEGER NOT NULL, base TEXT NOT NULL)`,
  `INSERT OR IGNORE INTO estado VALUES (1, 0, lower(hex(randomblob(8))))`,
  `CREATE TABLE IF NOT EXISTS obras (id TEXT PRIMARY KEY, datos TEXT NOT NULL CHECK (json_valid(datos)),
     titulo TEXT GENERATED ALWAYS AS (datos ->> '$.titulo') VIRTUAL, tipo TEXT GENERATED ALWAYS AS (datos ->> '$.tipo') VIRTUAL, total INTEGER GENERATED ALWAYS AS (datos ->> '$.total') VIRTUAL)`,
  `CREATE TABLE IF NOT EXISTS tomos (id TEXT PRIMARY KEY, datos TEXT NOT NULL CHECK (json_valid(datos)),
     obra_id TEXT GENERATED ALWAYS AS (datos ->> '$.obraId') VIRTUAL, lo_tengo INTEGER GENERATED ALWAYS AS (datos ->> '$.loTengo') VIRTUAL, sitio_id TEXT GENERATED ALWAYS AS (datos ->> '$.sitioId') VIRTUAL)`,
  `CREATE TABLE IF NOT EXISTS sitios (id TEXT PRIMARY KEY, datos TEXT NOT NULL CHECK (json_valid(datos)),
     nombre TEXT GENERATED ALWAYS AS (datos ->> '$.nombre') VIRTUAL)`,
  `CREATE TABLE IF NOT EXISTS salas (id TEXT PRIMARY KEY, datos TEXT NOT NULL CHECK (json_valid(datos)))`,
  `CREATE TABLE IF NOT EXISTS portadas (huella TEXT PRIMARY KEY, imagen TEXT NOT NULL, creado INTEGER NOT NULL)`,
]

const CABECERAS = {
  // La APK llama desde otro origen. Lo que protege los datos es la contraseña, no esto.
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PUT', 'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
}
const di = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CABECERAS, 'Content-Type': 'application/json' } })
const mal = (error: string, status: number) => di({ error }, status)

const resume = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
/** Tarda lo mismo acierte o no, para no dar pistas. */
async function iguales(a: string, b: string) {
  const [x, y] = await Promise.all([resume(a), resume(b)])
  let d = 0
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]
  return d === 0
}

export default {
  async fetch(p: Request, e: Entorno): Promise<Response> {
    if (p.method === 'OPTIONS') return new Response(null, { status: 204, headers: CABECERAS })
    const ruta = new URL(p.url).pathname
    if (!ruta.startsWith('/api/')) return mal('no-existe', 404)
    // Sin contraseña puesta, o con una corta, no se abre a nadie
    if (!e.CLAVE || e.CLAVE.length < MINIMO) return mal('sin-clave', 503)
    const dada = /^Bearer (.+)$/.exec(p.headers.get('Authorization') ?? '')?.[1] ?? ''
    // Viene codificada porque una cabecera no admite eñes ni acentos
    let clave = ''
    try { clave = decodeURIComponent(dada) } catch { /* no vale */ }
    if (!(await iguales(clave, e.CLAVE))) return mal('clave', 401)
    try { return await atiende(p, e.DB, ruta) } catch (x) {
      if (!/no such table/i.test(String(x))) { console.error(x); return mal('fallo', 500) }
      // Primera vez, o una tabla nueva: crear las que falten y repetir. Todas las rutas fallan antes de escribir nada.
      await e.DB.batch(ESQUEMA.map(s => e.DB.prepare(s)))
      return mal('preparando', 425)
    }
  },
}

async function atiende(p: Request, db: D1, ruta: string): Promise<Response> {
  if (ruta === '/api/estado' && p.method === 'GET') return di(await db.prepare('SELECT rev, base FROM estado').first())

  if (ruta === '/api/coleccion' && p.method === 'GET') {
    // En un solo lote, para que todo sea del mismo momento
    const [es, ...l] = await db.batch([db.prepare('SELECT rev, base FROM estado'), ...TABLAS.map(t => db.prepare(`SELECT datos FROM ${t}`)), db.prepare('SELECT huella FROM portadas')])
    return di({ ...es.results[0], ...Object.fromEntries(TABLAS.map((t, i) => [t, l[i].results.map(x => JSON.parse(x.datos))])), portadas: l[TABLAS.length].results.map(x => x.huella) })
  }

  if (ruta === '/api/cambios' && p.method === 'POST') {
    const c: any = await p.json().catch(() => null)
    // Las versiones de antes no mandan las habitaciones: se quedan como estén
    if (c?.poner && c.quitar) { c.poner.salas ??= []; c.quitar.salas ??= [] }
    const ficha = (x: any) => x && typeof x === 'object' && typeof x.id === 'string' && x.id.length > 0 && x.id.length < 200
    if (!c || !Number.isInteger(c.rev) || !TABLAS.every(t => Array.isArray(c.poner?.[t]) && c.poner[t].every(ficha) && Array.isArray(c.quitar?.[t]) && c.quitar[t].every((i: any) => typeof i === 'string'))) return mal('no-se-entiende', 400)
    // Si alguien ha escrito entre medias, rev pasa a NULL, la columna no lo admite y no entra nada del lote.
    const s = [db.prepare('UPDATE estado SET rev = CASE WHEN rev = ?1 THEN rev + 1 END').bind(c.rev)]
    for (const t of TABLAS) {
      for (let i = 0; i < c.poner[t].length; i += TROZO) s.push(db.prepare(`INSERT INTO ${t} (id, datos) SELECT value ->> '$.id', value FROM json_each(?1) WHERE true ON CONFLICT (id) DO UPDATE SET datos = excluded.datos`).bind(JSON.stringify(c.poner[t].slice(i, i + TROZO))))
      for (let i = 0; i < c.quitar[t].length; i += TROZO) s.push(db.prepare(`DELETE FROM ${t} WHERE id IN (SELECT value FROM json_each(?1))`).bind(JSON.stringify(c.quitar[t].slice(i, i + TROZO))))
    }
    // Portadas que ya no usa nadie. Se deja un día de margen a las que están a medio subir.
    if (c.quitar.obras.length || c.poner.obras.length) s.push(db.prepare(`DELETE FROM portadas WHERE creado < ?1 AND NOT EXISTS (SELECT 1 FROM obras WHERE instr(datos, '"@' || huella || '"')) AND NOT EXISTS (SELECT 1 FROM tomos WHERE instr(datos, '"@' || huella || '"'))`).bind(Date.now() - 86_400_000))
    try { await db.batch(s) } catch (x) { if (/NOT NULL/i.test(String(x))) return mal('adelantado', 409); throw x }
    return di({ rev: c.rev + 1 })
  }

  const h = /^\/api\/portadas\/([0-9a-f]{32})$/.exec(ruta)?.[1]
  if (h && p.method === 'GET') {
    const f = await db.prepare('SELECT imagen FROM portadas WHERE huella = ?1').bind(h).first<{ imagen: string }>()
    return f ? new Response(f.imagen, { headers: { ...CABECERAS, 'Content-Type': 'text/plain' } }) : mal('no-existe', 404)
  }
  if (h && p.method === 'PUT') {
    if (Number(p.headers.get('Content-Length') ?? 0) > TOPE) return mal('grande', 413)
    const im = await p.text()
    if (im.length > TOPE) return mal('grande', 413)
    if (!/^data:image\//.test(im) || [...(await resume(im))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('') !== h) return mal('no-se-entiende', 400)
    await db.prepare('INSERT INTO portadas VALUES (?1, ?2, ?3) ON CONFLICT (huella) DO UPDATE SET creado = excluded.creado').bind(h, im, Date.now()).run()
    return di({ ok: true })
  }
  return mal('no-existe', 404)
}
