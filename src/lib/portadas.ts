import { normaliza } from './texto'
import type { Tomo } from './tipos'

/** Para cada foto, el tomo al que va. null es que no se usa. */
export type Reparto = (number | null)[]

// Nombres que pone la cámara, el móvil o el navegador: su número no dice nada del tomo
const DE_CAMARA = /^(img|dsc|dscn|dscf|pxl|mvimg|gopr|p|cam|whatsapp|signal|telegram|screenshot|captura|descarga|download|images|unnamed)[\s.,]*\d|^(whatsapp|screenshot|captura|descarga|download|images|unnamed)\b/

/** El número de tomo que lleva el nombre de un archivo: "Faro Norte 03.jpg" → 3. */
export function numeroDe(archivo: string, titulo: string, total: number): number | null {
  let s = normaliza(archivo.replace(/\.[a-z0-9]{2,5}$/i, ''))
  if (DE_CAMARA.test(s)) return null
  // El título puede llevar números suyos: "20th Century Boys 5"
  const t = normaliza(titulo)
  if (t) s = ` ${s} `.replace(` ${t} `, ' ')
  s = s.replace(/\d+\s?x\s?\d+/g, ' ').replace(/(\d)\s+de\s+\d+/g, '$1')
  const vale = (x?: string) => { const n = Number(x); return x && n >= 1 && n <= total ? n : null }
  const dicho = /(?:^|[^a-z])(?:tomo|vol|volumen|volume|num|numero|n|t|v)[\s.]*0*(\d{1,3})(?!\d)/.exec(s)
  if (dicho) return vale(dicho[1])
  return vale([...s.matchAll(/(?<!\d)\d{1,3}(?!\d)/g)].at(-1)?.[0])
}

/**
 * Propone un tomo para cada foto. Primero las que lo dicen en el nombre; las demás, por orden,
 * en los tomos que tienes sin portada, luego en los que te faltan y solo al final en los que ya tienen.
 */
export function reparte(archivos: string[], titulo: string, total: number, tomos: Map<number, Tomo>): Reparto {
  const usados = new Set<number>()
  const r: Reparto = archivos.map(a => { const n = numeroDe(a, titulo, total); if (n === null || usados.has(n)) return null; usados.add(n); return n })
  const orden = (n: number) => (tomos.get(n)?.portada ? 2 : tomos.get(n)?.loTengo ? 0 : 1)
  const libres = Array.from({ length: total }, (_, i) => i + 1).filter(n => !usados.has(n)).sort((a, b) => orden(a) - orden(b) || a - b)
  return r.map(n => n ?? libres.shift() ?? null)
}

/** Cambia el tomo de una foto. Si otra ya lo tenía, se lo cambian: nunca hay dos fotos para el mismo. */
export const cambiaReparto = (r: Reparto, i: number, n: number | null): Reparto => r.map((x, k) => (k === i ? n : n !== null && x === n ? r[i] : x))

/** Los tomos que ya tienen portada y la perderían. */
export const seSustituyen = (r: Reparto, tomos: Map<number, Tomo>) => r.filter((n): n is number => n !== null && !!tomos.get(n)?.portada).sort((a, b) => a - b)
