export type Ficha = { id: string; mod?: number }
/** Cómo estaba cada ficha la última vez que los dos aparatos coincidieron: id → fecha */
export type Base = Record<string, number>

/**
 * Junta lo de aquí con lo de fuera, ficha a ficha.
 * - Si solo cambió un lado, vale ese lado (también si lo que hizo fue borrar).
 * - Si cambiaron los dos, vale lo más reciente.
 * - Si uno borró y el otro cambió, se conserva: es mejor que sobre a que falte.
 */
export function mezcla<T extends Ficha>(aqui: T[], fuera: T[], base: Base): T[] {
  const A = new Map(aqui.map(x => [x.id, x])), F = new Map(fuera.map(x => [x.id, x])), salida: T[] = []
  for (const id of new Set([...A.keys(), ...F.keys()])) {
    const a = A.get(id), f = F.get(id), b = base[id]
    if (a && f) salida.push((a.mod ?? 0) > (f.mod ?? 0) ? a : f)
    else if (a) { if (b === undefined || a.mod !== b) salida.push(a) }
    else if (f) { if (b === undefined || f.mod !== b) salida.push(f) }
  }
  return salida
}

export const baseDe = (l: Ficha[]): Base => Object.fromEntries(l.map(x => [x.id, x.mod ?? 0]))
