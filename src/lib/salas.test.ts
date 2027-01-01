import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { esOscuro } from './aspecto'
import { db, decora, mudaSala } from './db'
import { claveSala, conCosa, huecos, mueve, ordena, reparte, salaDe } from './salas'
import type { Sitio } from './tipos'

const s = (id: string, donde = 'Salón', x = {}): Sitio => ({ id, nombre: id, tipo: 'madera', donde, creado: 1, ...x })

describe('la habitación', () => {
  it('los muebles van en el orden elegido y los nuevos al final', () => {
    expect(ordena([s('a'), s('b'), s('c'), s('d')], ['c', 'a', 'ya-no-esta']).map(x => x.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(mueve(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']); expect(mueve(['a', 'b'], 'b', 1)).toEqual(['a', 'b'])
  })
  it('lo que había junto a un mueble que se quita no se pierde', () => {
    const l = huecos([s('a'), s('b')], [{ tras: 'a', suelo: 'gato' }, { tras: 'quitado', suelo: 'butaca' }])
    expect(l).toEqual([{ tras: '' }, { tras: 'a', suelo: 'gato' }, { tras: 'b', suelo: 'butaca' }])
  })
  it('poner, cambiar y quitar', () => {
    let l = conCosa(huecos([s('a')]), 'a', 'pared', 'cuadro', 'obra1'); expect(l).toEqual([{ tras: 'a', pared: 'cuadro', obra: 'obra1' }])
    l = conCosa(huecos([s('a')], l), 'a', 'suelo', 'puf'); expect(l[0]).toMatchObject({ pared: 'cuadro', obra: 'obra1', suelo: 'puf' })
    l = conCosa(huecos([s('a')], l), 'a', 'pared', 'reloj'); expect(l[0].obra).toBeUndefined()
    l = conCosa(huecos([s('a')], conCosa(huecos([s('a')], l), 'a', 'pared')), 'a', 'suelo'); expect(l).toEqual([])
  })
  it('el cuadro cuelga encima del puf, y al lado de la máquina, que no deja sitio', () => {
    const a = reparte({ tras: '', pared: 'cuadro', suelo: 'puf' })!, b = reparte({ tras: '', pared: 'cuadro', suelo: 'recreativa' })!
    expect(a.w).toBe(60); expect(a.pared!.y).toBeGreaterThan(35); expect(b.w).toBe(108); expect(b.suelo!.x).toBe(40)
    expect(reparte({ tras: '', pared: 'de-otra-version' })).toBeUndefined()
  })
  it('claro, oscuro o lo que diga el aparato', () => { expect([esOscuro('oscuro', false), esOscuro('claro', true), esOscuro(null, true), esOscuro('auto', false)]).toEqual([true, false, true, false]) })
})

describe('guardarla', () => {
  beforeEach(async () => { await db.sitios.clear(); await db.salas.clear() })
  it('da igual cómo se escriba el nombre, y un cambio no borra lo demás', async () => {
    await db.sitios.add(s('a')); await decora(' salón', { pared: 'rosa' }); await decora('Salón', { suelo: 'nogal' })
    expect(await db.salas.toArray()).toMatchObject([{ id: 'sala:salón', pared: 'rosa', suelo: 'nogal' }])
  })
  it('lo del ejemplo no se mezcla con lo tuyo', async () => {
    await db.sitios.add(s('e', 'Salón', { ejemplo: true })); await db.salas.add({ id: claveSala('salón', true), pared: 'noche', ejemplo: true })
    await decora('Salón', { suelo: 'nogal' }); expect(await db.salas.count()).toBe(1)
    await db.sitios.add(s('mio')); await decora('Salón', { pared: 'rosa' })
    const salas = await db.salas.toArray(); expect(salas).toHaveLength(2)
    expect(salaDe({ salas }, 'salón')).toMatchObject({ id: 'sala:salón', pared: 'rosa', suelo: 'nogal' }); expect(salaDe({ salas }, 'salón')!.ejemplo).toBeUndefined()
  })
  it('al cambiar el nombre a la habitación, la decoración va detrás', async () => {
    await db.sitios.bulkAdd([s('a'), s('b')]); await decora('Salón', { pared: 'rosa' })
    await db.sitios.update('a', { donde: 'Estudio' }); await mudaSala('Salón', 'Estudio'); expect(salaDe({ salas: await db.salas.toArray() }, 'estudio')).toBeUndefined()
    await db.sitios.update('b', { donde: 'Estudio' }); await mudaSala('Salón', 'Estudio'); expect((await db.salas.toArray()).map(x => x.id)).toEqual(['sala:estudio'])
  })
})
