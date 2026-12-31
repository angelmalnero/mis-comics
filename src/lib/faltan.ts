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
