import Dexie, { type EntityTable } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { idTomo, type Datos, type Obra, type Sitio, type Tomo } from './tipos'

export const db = new Dexie('mis-comics') as Dexie & {
  obras: EntityTable<Obra, 'id'>
  tomos: EntityTable<Tomo, 'id'>
  sitios: EntityTable<Sitio, 'id'>
  /** Cosas de este aparato: no van en las copias ni se sincronizan */
  aparato: EntityTable<{ clave: string; valor: any }, 'clave'>
}
db.version(1).stores({ obras: 'id, tocado', tomos: 'id, obraId, sitioId, isbn', sitios: 'id, creado' })
db.version(2).stores({ aparato: 'clave' }).upgrade(async tx => {
  for (const t of ['obras', 'tomos', 'sitios']) await tx.table(t).toCollection().modify(x => { x.mod ??= x.tocado ?? x.creado ?? Date.now() })
})

/** Las escrituras que llegan de otro aparato conservan su fecha y no cuentan como cambio de aquí. */
let deFuera = false
export async function comoLlega<T>(f: () => Promise<T>) { deFuera = true; try { return await f() } finally { deFuera = false } }
export const alCambiar = new Set<() => void>()
const avisa = () => alCambiar.forEach(f => f())

for (const t of [db.obras, db.tomos, db.sitios]) {
  t.hook('creating', (_, x: any) => { if (!deFuera) { x.mod = Date.now(); avisa() } })
  t.hook('updating', c => { if (!deFuera && Object.keys(c).length) { avisa(); return { mod: Date.now() } } })
  t.hook('deleting', () => { if (!deFuera) avisa() })
}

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

/** Varias portadas de una vez: o entran todas o ninguna. */
export const ponPortadas = (obraId: string, portadas: Map<number, string>) =>
  db.transaction('rw', db.obras, db.tomos, async () => { for (const [n, portada] of portadas) await cambiaTomos(obraId, [n], { portada }) })

/** Lo encontrado por ISBN: el código y la portada de cada tomo y, si le faltaba, la de la serie. Todo o nada. */
export const ponHalladas = (obraId: string, halladas: Map<number, { isbn: string; portada?: string }>, serie?: { portada: string; color: string }) =>
  db.transaction('rw', db.obras, db.tomos, async () => {
    for (const [n, x] of halladas) await cambiaTomos(obraId, [n], { isbn: x.isbn, ...(x.portada ? { portada: x.portada } : {}) })
    if (serie) await db.obras.update(obraId, serie)
  })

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
