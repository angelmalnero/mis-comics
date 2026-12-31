import Dexie, { type EntityTable } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { idTomo, type Datos, type Obra, type Sitio, type Tomo } from './tipos'

export const db = new Dexie('mis-comics') as Dexie & {
  obras: EntityTable<Obra, 'id'>
  tomos: EntityTable<Tomo, 'id'>
  sitios: EntityTable<Sitio, 'id'>
}
db.version(1).stores({ obras: 'id, tocado', tomos: 'id, obraId, sitioId, isbn', sitios: 'id, creado' })

export const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10))

export function useDatos(): Datos | undefined {
  return useLiveQuery(async () => {
    const [obras, tomos, sitios] = await Promise.all([db.obras.orderBy('tocado').reverse().toArray(), db.tomos.toArray(), db.sitios.orderBy('creado').toArray()])
    return { obras, tomos, sitios }
  })
}

/** Cambia un tomo sin tocar el resto de sus datos. Si no existe, lo crea. */
export async function cambiaTomos(obraId: string, numeros: number[], cambio: Partial<Tomo>) {
  await db.transaction('rw', db.obras, db.tomos, async () => {
    const ids = numeros.map(n => idTomo(obraId, n))
    const antes = await db.tomos.bulkGet(ids)
    await db.tomos.bulkPut(numeros.map((numero, i) => ({ id: ids[i], obraId, numero, loTengo: false, ...antes[i], ...cambio })))
    const obra = await db.obras.get(obraId), max = Math.max(...numeros)
    if (obra) await db.obras.update(obraId, { tocado: Date.now(), ...(cambio.loTengo && obra.total !== null && max > obra.total ? { total: max } : {}) })
  })
}

export const borraObra = (id: string) =>
  db.transaction('rw', db.obras, db.tomos, async () => {
    await db.tomos.where('obraId').equals(id).delete()
    await db.obras.delete(id)
  })

/** Al quitar un sitio los cómics no se pierden: se quedan sin sitio apuntado. */
export const borraSitio = (id: string) =>
  db.transaction('rw', db.sitios, db.tomos, async () => {
    await db.tomos.where('sitioId').equals(id).modify(t => { delete t.sitioId })
    await db.sitios.delete(id)
  })
