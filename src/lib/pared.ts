import { useSyncExternalStore } from 'react'

/** Color de la pared. `tinta` es el color de las letras que van encima. Es cosa de cada aparato: no se sincroniza. */
export const PAREDES = {
  niebla: { nombre: 'Niebla', color: '#c6d3d9', oscura: false },
  blanca: { nombre: 'Blanca', color: '#efecea', oscura: false },
  salvia: { nombre: 'Salvia', color: '#bccbb3', oscura: false },
  rosa: { nombre: 'Rosa', color: '#ecc9c6', oscura: false },
  cereza: { nombre: 'Cereza', color: '#8e2136', oscura: true },
  noche: { nombre: 'Noche', color: '#2c3550', oscura: true },
} as const
export type Pared = keyof typeof PAREDES
const CLAVE = 'pared', oyen = new Set<() => void>()

export const esPared = (x: unknown): x is Pared => typeof x === 'string' && Object.hasOwn(PAREDES, x)
function lee(): Pared { try { const x = localStorage.getItem(CLAVE); return esPared(x) ? x : 'niebla' } catch { return 'niebla' } }
let actual: Pared | undefined
const dame = () => (actual ??= lee())

export function pintaPared() {
  const p = PAREDES[dame()], e = document.documentElement.style
  e.setProperty('--pared', p.color); e.setProperty('--enpared', p.oscura ? '#fff6ee' : '#25121a')
}
export function ponPared(p: Pared) { actual = p; try { localStorage.setItem(CLAVE, p) } catch { /* sin guardar, dura hasta cerrar */ } pintaPared(); oyen.forEach(f => f()) }
export const usePared = () => useSyncExternalStore(f => { oyen.add(f); return () => { oyen.delete(f) } }, dame)
