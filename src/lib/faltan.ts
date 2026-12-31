import type { Datos, Obra, Tomo } from './tipos'

export const tengo = (obra: Obra, tomos: Tomo[]) =>
  tomos.filter(t => t.obraId === obra.id && t.loTengo).map(t => t.numero).sort((a, b) => a - b)

/** Los que faltan se calculan siempre, nunca se guardan. */
export function faltan(obra: Obra, tomos: Tomo[]): number[] {
  if (obra.total === null) return []
  const mios = new Set(tengo(obra, tomos))
  return Array.from({ length: obra.total }, (_, i) => i + 1).filter(n => !mios.has(n))
}

export function estadoDe(obra: Obra, tomos: Tomo[]): { texto: string; pendiente: boolean } {
  const mios = tengo(obra, tomos).length
  if (obra.tipo === 'unico') return mios ? { texto: 'Tomo único', pendiente: false } : { texto: 'Tomo único, lo quieres', pendiente: true }
  if (obra.total === null) return { texto: mios === 1 ? 'Tienes 1 tomo' : `Tienes ${mios} tomos`, pendiente: false }
  const f = faltan(obra, tomos).length
  if (f) return { texto: `Tienes ${mios} de ${obra.total}, ${f === 1 ? 'falta' : 'faltan'} ${f}`, pendiente: true }
  return { texto: obra.estado === 'abierta' ? `Al día, ${obra.total} publicados` : `Completa, ${obra.total} tomos`, pendiente: false }
}

/** Cuántos números hay que dibujar en el carrusel. */
export const cuantos = (obra: Obra, tomos: Tomo[]) =>
  Math.max(obra.total ?? 0, ...tomos.filter(t => t.obraId === obra.id && t.loTengo).map(t => t.numero), 1)

/** Si puede haber más números de los apuntados. */
export const sigueSaliendo = (obra: Obra) => obra.tipo === 'serie' && (obra.total === null || obra.estado === 'abierta')

/** El número que toca conseguir después, si la serie puede seguir y no falta ninguno de los que se sabe que hay. */
export function siguiente(obra: Obra, tomos: Tomo[]): number | undefined {
  if (!sigueSaliendo(obra) || faltan(obra, tomos).length) return
  const n = Math.max(obra.total ?? 0, tengo(obra, tomos).at(-1) ?? 0) + 1
  return n > 999 ? undefined : n
}

/** Cada tomo con su portada, salvo que la serie ya tuviera un dibujo preparado o se elija otra cosa. */
export const vistaLomos = (obra: Obra) => obra.lomos ?? (obra.panorama || obra.encuadre ? 'dibujo' : 'portadas')

/** Unos pocos números seguidos, con el primero que falta a la vista. */
export function trozo(total: number, falta: number, cuantos = 6): number[] {
  const desde = Math.max(1, Math.min(falta - 3, total - cuantos + 1))
  return Array.from({ length: Math.min(cuantos, total) }, (_, i) => desde + i)
}

/** Agrupa los tomos de una obra por el sitio donde están. */
export function dondeEsta(obra: Obra, d: Datos) {
  const grupos = new Map<string | undefined, number[]>()
  for (const t of d.tomos) {
    if (t.obraId !== obra.id || !t.loTengo) continue
    const s = d.sitios.some(x => x.id === t.sitioId) ? t.sitioId : undefined
    grupos.set(s, [...(grupos.get(s) ?? []), t.numero])
  }
  return [...grupos].map(([id, numeros]) => ({ sitio: d.sitios.find(s => s.id === id), numeros: numeros.sort((a, b) => a - b) }))
}
