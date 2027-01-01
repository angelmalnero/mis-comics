/** Colores de pared. `oscura` dice si las letras de encima van claras. Las claves se guardan: no cambiarlas. */
export const PAREDES = {
  niebla: { nombre: 'Niebla', color: '#c6d3d9', oscura: false },
  blanca: { nombre: 'Blanca', color: '#efecea', oscura: false },
  salvia: { nombre: 'Salvia', color: '#bccbb3', oscura: false },
  rosa: { nombre: 'Rosa', color: '#ecc9c6', oscura: false },
  mostaza: { nombre: 'Mostaza', color: '#e2b964', oscura: false },
  cereza: { nombre: 'Cereza', color: '#8e2136', oscura: true },
  petroleo: { nombre: 'Petróleo', color: '#1f5a66', oscura: true },
  noche: { nombre: 'Noche', color: '#2c3550', oscura: true },
  grafito: { nombre: 'Grafito', color: '#414047', oscura: true },
} as const
export type Pared = keyof typeof PAREDES
export const esPared = (x: unknown): x is Pared => typeof x === 'string' && Object.hasOwn(PAREDES, x)

/** Hasta la versión 0.1.16 había un solo color para toda la casa, guardado en cada aparato. Vale para las habitaciones sin decorar. */
export function paredDeAntes(): Pared { try { const x = localStorage.getItem('pared'); return esPared(x) ? x : 'niebla' } catch { return 'niebla' } }
