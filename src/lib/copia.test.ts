import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { copia, lee, recupera } from './copia'
import { borraSitio, cambiaTomos, db, decora } from './db'

beforeEach(async () => {
  await Promise.all([db.obras.clear(), db.tomos.clear(), db.sitios.clear(), db.salas.clear()])
  await db.obras.add({ id: 'a', titulo: 'A', tipo: 'serie', estado: 'cerrada', total: 3, autores: '', editorial: '', color: '#000', creado: 1, tocado: 1, portada: 'data:x' })
  await db.sitios.add({ id: 's', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 1 })
})

it('exportar, vaciar e importar deja todo igual', async () => {
  await cambiaTomos('a', [1, 2], { loTengo: true, sitioId: 's' })
  await decora('', { pared: 'rosa' })
  const antes = await copia()
  await recupera({ obras: [], tomos: [], sitios: [], salas: [] })
  expect(await db.salas.count()).toBe(0)
  expect(await db.obras.count()).toBe(0)
  await recupera(lee(antes))
  const limpia = (t: string) => t.replace(/,"mod":\d+/g, '')
  expect(limpia(await copia())).toBe(limpia(antes))
})
it('un archivo malo no borra nada', async () => {
  expect(() => lee('{"obras":[]}')).toThrow(); expect(() => lee('hola')).toThrow()
  expect(await db.obras.count()).toBe(1)
})
it('marcar un tomo conserva sus notas', async () => {
  await cambiaTomos('a', [1], { loTengo: true, comentario: 'bueno' })
  await cambiaTomos('a', [1], { sitioId: 's' })
  expect(await db.tomos.get('a:1')).toMatchObject({ loTengo: true, comentario: 'bueno', sitioId: 's' })
})
it('tener un tomo por encima del total sube el total', async () => {
  await cambiaTomos('a', [5], { loTengo: true })
  expect((await db.obras.get('a'))!.total).toBe(5)
})
it('quitar una caja no borra los cómics', async () => {
  await cambiaTomos('a', [1], { loTengo: true, sitioId: 's' })
  await borraSitio('s')
  const t = await db.tomos.get('a:1')
  expect(t!.loTengo).toBe(true); expect(t!.sitioId).toBeUndefined()
})
it('una copia de antes de las habitaciones vale, y no quita la decoración', async () => {
  await decora('', { pared: 'rosa' })
  const { salas: _, ...vieja } = JSON.parse(await copia())
  await recupera(lee(JSON.stringify(vieja)))
  expect(await db.obras.count()).toBe(1); expect(await db.salas.count()).toBe(1)
  expect(() => lee(JSON.stringify({ ...vieja, salas: [{}] }))).toThrow()
})
