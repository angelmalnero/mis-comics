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

async function pide(url: string) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 5000)
  try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null } catch { return null } finally { clearTimeout(t) }
}

/** Bases de datos abiertas. Con ediciones españolas fallan bastante, por eso siempre se puede escribir a mano. */
export async function buscaIsbn(isbn: string): Promise<Hallazgo | null> {
  const ol = (await pide(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`))?.[`ISBN:${isbn}`]
  if (ol?.title) return { ...parteTitulo(ol.title), autores: (ol.authors ?? []).map((a: any) => a.name).join(', '), editorial: ol.publishers?.[0]?.name ?? '', portada: ol.cover?.large }
  const g = (await pide(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`))?.items?.[0]?.volumeInfo
  if (g?.title) return { ...parteTitulo(g.title), autores: (g.authors ?? []).join(', '), editorial: g.publisher ?? '', portada: g.imageLinks?.thumbnail?.replace('http:', 'https:') }
  return null
}
