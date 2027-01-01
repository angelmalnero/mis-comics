export const normaliza = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9€.,]+/g, ' ').trim()

/** [1,2,3,5] → "del 1 al 3 y 5" */
export function rangos(numeros: number[]): string {
  const n = [...new Set(numeros)].sort((a, b) => a - b)
  const partes: string[] = []
  for (let i = 0; i < n.length; ) {
    let j = i
    while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++
    if (j - i >= 2) partes.push(`del ${n[i]} al ${n[j]}`)
    else for (let k = i; k <= j; k++) partes.push(String(n[k]))
    i = j + 1
  }
  return lista(partes)
}

export const lista = (p: string[]) => (p.length < 2 ? (p[0] ?? '') : `${p.slice(0, -1).join(', ')} y ${p[p.length - 1]}`)

/** "1-6, 8" → [1,2,3,4,5,6,8]. Devuelve null si no se entiende. */
export function leeRangos(s: string): number[] | null {
  const salida = new Set<number>()
  for (const parte of s.split(/[,;\s]+(?:y\s+)?/).filter(Boolean)) {
    const m = parte.match(/^(\d{1,4})(?:-(\d{1,4}))?$/)
    if (!m) return null
    const a = +m[1], b = m[2] ? +m[2] : a
    if (a < 1 || b < a || b - a > 999) return null
    for (let i = a; i <= b; i++) salida.add(i)
  }
  return [...salida].sort((x, y) => x - y)
}

/** Lo contrario de `leeRangos`: [1,2,3,8] → "1-3, 8" */
export function escribeRangos(numeros: number[]): string {
  const n = [...new Set(numeros)].sort((a, b) => a - b), p: string[] = []
  for (let i = 0, j; i < n.length; i = j + 1) { j = i; while (n[j + 1] === n[j] + 1) j++; p.push(i === j ? `${n[i]}` : `${n[i]}-${n[j]}`) }
  return p.join(', ')
}

export const euros = (centimos: number) =>
  (centimos / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'

/** Lee un precio escrito a mano o un trozo copiado de la tienda. Si hay rebajado, se queda con ese. */
export function leePrecio(s: string): number | null {
  const especial = s.match(/(?:special price|precio especial|oferta)\D{0,12}(\d{1,4}[.,]\d{1,2})/i)
  const m = especial ?? s.match(/(\d{1,4}(?:[.,]\d{1,2})?)\s*€/) ?? s.trim().match(/^(\d{1,4}(?:[.,]\d{1,2})?)$/)
  if (!m) return null
  const c = Math.round(parseFloat(m[1].replace(',', '.')) * 100)
  return c > 0 ? c : null
}

function distancia1(a: string, b: string) {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0, j = 0, fallos = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++fallos > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else { i++; j++ }
  }
  return fallos + (a.length - i) + (b.length - j) <= 1
}

const VACIAS = new Set(['el', 'la', 'los', 'las', 'de', 'del', 'un', 'una', 'y', 'en', 'the', 'of', 'a', 'al'])

/** Busca de qué se habla en una frase. Perdona una errata en palabras largas. */
export function encuentra<T>(frase: string, cosas: T[], nombre: (c: T) => string): T | undefined {
  const palabras = normaliza(frase).replace(/[.,€]/g, ' ').split(/\s+/)
  let mejor: T | undefined, puntos = 0
  for (const c of cosas) {
    const claves = normaliza(nombre(c)).replace(/[.,€]/g, ' ').split(/\s+/).filter(p => p && !VACIAS.has(p))
    if (!claves.length) continue
    const dan = claves.filter(k => palabras.some(p => p === k || (k.length >= 5 && distancia1(p, k)))).length
    const p = dan / claves.length
    const total = p + dan * 0.01
    if ((p === 1 || (p >= 0.5 && dan * 1 >= 1 && claves.some(k => k.length >= 5 && palabras.some(q => distancia1(q, k))))) && total > puntos) {
      mejor = c; puntos = total
    }
  }
  return mejor
}
