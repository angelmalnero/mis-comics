import type { Obra, Tomo } from './tipos'

export type Hallazgo = { titulo: string; numero?: number; autores: string; editorial: string; portada?: string }

export const limpiaIsbn = (s: string) => s.replace(/[^0-9Xx]/g, '').toUpperCase()
export function isbnValido(s: string) {
  const n = limpiaIsbn(s)
  return /^97[789]\d{10}$/.test(n) && [...n].reduce((t, c, i) => t + +c * (i % 2 ? 3 : 1), 0) % 10 === 0
}

/** "Faro Norte 7" → título y número */
export function parteTitulo(t: string): { titulo: string; numero?: number } {
  const m = t.trim().match(/^(.+?)[\s,.:#-]*(?:(?:vol(?:umen)?|tomo|n[ºo°]?|núm(?:ero)?)[.\s]*)?(\d{1,3})(?:\s*(?:de|\/)\s*\d+)?\s*$/i)
  return m && !/\d$/.test(m[1]) ? { titulo: m[1].replace(/[\s,.:#-]+$/, ''), numero: +m[2] } : { titulo: t.trim() }
}

async function pide(url: string, ms = 5000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms)
  try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null } catch { return null } finally { clearTimeout(t) }
}

/** Las grapas llevan un código de revista (977…), que ninguna base de libros conoce. */
export const claseIsbn = (s: string): 'vacio' | 'mal' | 'grapa' | 'bien' => {
  const n = limpiaIsbn(s)
  return !n ? 'vacio' : n.startsWith('977') ? 'grapa' : isbnValido(n) ? 'bien' : 'mal'
}

/** Los tomos tuyos que se ven sin portada. El 1 enseña la de la serie, si la hay. */
export const sinPortada = (obra: Obra, tomos: Tomo[]) =>
  tomos.filter(t => t.obraId === obra.id && t.loTengo && !t.portada && !(t.numero === 1 && obra.portada)).sort((a, b) => a.numero - b.numero)

export type Hallada = { titulo: string; url?: string }
/**
 * Pregunta por muchos ISBN de una vez a Open Library, que deja usar sus portadas y descargarlas desde la app.
 * No se usa Google Books: no deja descargar la imagen desde otra página ni guardarla.
 * null si no ha contestado; lo que no está en el mapa es que no lo conoce.
 */
export async function portadasDe(isbns: string[]): Promise<Map<string, Hallada> | null> {
  const l = [...new Set(isbns)], m = new Map<string, Hallada>()
  for (let i = 0; i < l.length; i += 50) {
    const j = await pide(`https://openlibrary.org/api/books?bibkeys=${l.slice(i, i + 50).map(x => 'ISBN:' + x).join(',')}&format=json&jscmd=data`, 20000)
    if (!j) return null
    for (const x of l) { const b = j['ISBN:' + x]; if (b) m.set(x, { titulo: b.title ?? '', url: b.cover?.large }) }
  }
  return m
}

/** Si la serie no tiene portada, se queda con la del primer tomo que la consiga. */
export const paraLaSerie = (obra: Obra, nuevas: Map<number, { portada?: string }>) =>
  obra.portada ? undefined : [...nuevas].filter(([, x]) => x.portada).sort(([a], [b]) => a - b)[0]?.[1].portada

/** Bases de datos abiertas. Con ediciones españolas fallan bastante, por eso siempre se puede escribir a mano. */
export async function buscaIsbn(isbn: string): Promise<Hallazgo | null> {
  const ol = (await pide(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`))?.[`ISBN:${isbn}`]
  if (ol?.title) return { ...parteTitulo(ol.title), autores: (ol.authors ?? []).map((a: any) => a.name).join(', '), editorial: ol.publishers?.[0]?.name ?? '', portada: ol.cover?.large }
  const g = (await pide(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`))?.items?.[0]?.volumeInfo
  if (g?.title) return { ...parteTitulo(g.title), autores: (g.authors ?? []).join(', '), editorial: g.publisher ?? '' }
  return null
}
