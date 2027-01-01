import { db } from './db'
import type { Datos } from './tipos'

export async function copia(): Promise<string> {
  const [obras, tomos, sitios, salas] = await Promise.all([db.obras.toArray(), db.tomos.toArray(), db.sitios.toArray(), db.salas.toArray()])
  return JSON.stringify({ app: 'mis-comics', version: 1, obras, tomos, sitios, salas })
}

export function lee(texto: string): Datos {
  let j: any
  try { j = JSON.parse(texto) } catch { throw new Error('Este archivo no es una copia de Mis cómics.') }
  const bien = j?.app === 'mis-comics' && j.version === 1 && ['obras', 'tomos', 'sitios'].every(k => Array.isArray(j[k])) &&
    j.obras.every((o: any) => typeof o.id === 'string' && typeof o.titulo === 'string') &&
    j.tomos.every((t: any) => typeof t.id === 'string' && Number.isInteger(t.numero)) && j.sitios.every((s: any) => typeof s.id === 'string') &&
    (j.salas === undefined || (Array.isArray(j.salas) && j.salas.every((s: any) => typeof s.id === 'string')))
  if (!bien) throw new Error('Este archivo no es una copia de Mis cómics.')
  return { obras: j.obras, tomos: j.tomos, sitios: j.sitios, salas: j.salas }
}

/** Sustituye todo de una vez: o entra la copia entera o no cambia nada. Las copias de antes no traen la decoración de las habitaciones: se deja la que haya. */
export async function recupera(d: Datos) {
  await db.transaction('rw', db.obras, db.tomos, db.sitios, db.salas, async () => {
    await Promise.all([db.obras.clear(), db.tomos.clear(), db.sitios.clear()])
    await Promise.all([db.obras.bulkAdd(d.obras), db.tomos.bulkAdd(d.tomos), db.sitios.bulkAdd(d.sitios)])
    if (d.salas) { await db.salas.clear(); await db.salas.bulkAdd(d.salas) }
  })
}
