import { describe, expect, it } from 'vitest'
import { estadoDe, faltan, siguiente, trozo, vistaLomos } from './faltan'
import { preparaPedido } from './pedido'
import { responde } from './preguntas'
import { encuentra, leePrecio, leeRangos, rangos } from './texto'
import { idTomo, type Datos, type Obra, type Sitio, type Tomo } from './tipos'

const obra = (id: string, titulo: string, total: number | null, x: Partial<Obra> = {}): Obra => ({ id, titulo, tipo: 'serie', estado: 'cerrada', total, autores: '', editorial: '', color: '#000', creado: 0, tocado: 0, ...x })
const tomos = (id: string, ns: number[], x: Partial<Tomo> = {}): Tomo[] => ns.map(numero => ({ id: idTomo(id, numero), obraId: id, numero, loTengo: true, ...x }))
const sitio = (id: string, nombre: string, donde = ''): Sitio => ({ id, nombre, donde, tipo: 'carton', creado: 0 })

const d: Datos = {
  obras: [
    obra('mm', 'Absolute Martian Manhunter', 6, { precio: 313, estado: 'abierta' }),
    obra('sp', 'Ultimate Spider-Man', 10, { precio: 400 }),
    obra('om', 'Marvel Omnibus Daredevil', 1, { tipo: 'unico' }),
  ],
  tomos: [...tomos('mm', [1, 2, 3, 5], { sitioId: 'c1' }), ...tomos('sp', [1, 2], { sitioId: 'c2' }), ...tomos('sp', [3], { sitioId: 'e1' }), ...tomos('om', [1], { sitioId: 'e1' })],
  sitios: [sitio('c1', 'Caja 1', 'trastero'), sitio('c2', 'Caja 2'), sitio('e1', 'Estantería 1')],
}

describe('series que siguen saliendo', () => {
  const sin = obra('x', 'X', null, { estado: 'abierta' })
  it('siempre hay un hueco para el siguiente, aunque no se sepa el total', () => { expect(siguiente(sin, [])).toBe(1); expect(siguiente(sin, tomos('x', [1, 2, 7]))).toBe(8); expect(siguiente({ ...sin, estado: 'cerrada' }, tomos('x', [1]))).toBe(2) })
  it('con total, solo cuando estás al día', () => { const o = { ...sin, total: 3 }; expect(siguiente(o, tomos('x', [1, 2]))).toBeUndefined(); expect(siguiente(o, tomos('x', [1, 2, 3]))).toBe(4) })
  it('ni en las acabadas ni en los tomos únicos', () => { expect(siguiente({ ...sin, total: 2, estado: 'cerrada' }, tomos('x', [1, 2]))).toBeUndefined(); expect(siguiente(obra('x', 'X', 1, { tipo: 'unico', estado: 'abierta' }), tomos('x', [1]))).toBeUndefined(); expect(siguiente(sin, tomos('x', [999]))).toBeUndefined() })
})
describe('la estantería de la serie', () => {
  it('cada tomo con su portada, salvo que ya hubiera un dibujo', () => { const o = obra('x', 'X', 3), encuadre = { x: 0.5, y: 0.5, zoom: 1, forma: 1 }; expect(vistaLomos(o)).toBe('portadas'); expect(vistaLomos({ ...o, panorama: 'p' })).toBe('dibujo'); expect(vistaLomos({ ...o, encuadre })).toBe('dibujo'); expect(vistaLomos({ ...o, encuadre, lomos: 'portadas' })).toBe('portadas') })
  it('el trozo enseña el que falta sin pasarse', () => { expect(trozo(3, 2)).toEqual([1, 2, 3]); expect(trozo(20, 1)).toEqual([1, 2, 3, 4, 5, 6]); expect(trozo(20, 10)).toEqual([7, 8, 9, 10, 11, 12]); expect(trozo(20, 20)).toEqual([15, 16, 17, 18, 19, 20]) })
})
describe('qué falta', () => {
  it('huecos en medio', () => expect(faltan(d.obras[0], d.tomos)).toEqual([4, 6]))
  it('sin ningún tomo', () => expect(faltan(obra('x', 'X', 3), [])).toEqual([1, 2, 3]))
  it('total desconocido', () => expect(faltan(obra('x', 'X', null), tomos('x', [1, 4]))).toEqual([]))
  it('un tomo desmarcado cuenta como que falta', () => expect(faltan(obra('x', 'X', 1), tomos('x', [1], { loTengo: false }))).toEqual([1]))
  it('textos de estado', () => {
    expect(estadoDe(obra('x', 'X', 2), tomos('x', [1, 2])).texto).toBe('Completa, 2 tomos')
    expect(estadoDe(obra('x', 'X', 2, { estado: 'abierta' }), tomos('x', [1, 2])).texto).toBe('Al día, 2 publicados')
    expect(estadoDe(d.obras[2], d.tomos).texto).toBe('Tomo único')
  })
})

describe('textos', () => {
  it('rangos', () => { expect(rangos([5, 1, 2, 3])).toBe('del 1 al 3 y 5'); expect(rangos([1, 2])).toBe('1 y 2'); expect(rangos([])).toBe('') })
  it('lee rangos', () => { expect(leeRangos('1-3, 7')).toEqual([1, 2, 3, 7]); expect(leeRangos('')).toEqual([]); expect(leeRangos('uno')).toBeNull(); expect(leeRangos('5-2')).toBeNull() })
  it('precio escrito o copiado de la tienda', () => {
    expect(leePrecio('3,13')).toBe(313); expect(leePrecio('20')).toBe(2000)
    expect(leePrecio('Regular Price 3,30 € -5% Special Price 3,13 €')).toBe(313); expect(leePrecio('hola')).toBeNull()
  })
  it('perdona una errata', () => expect(encuentra('donde esta ultimate espiderman o spidermn', [{ n: 'Ultimate Spiderman' }], x => x.n)?.n).toBe('Ultimate Spiderman'))
})

describe('preguntas a Tomo', () => {
  const r = (q: string) => responde(q, d).texto
  it('dónde está una serie', () => expect(r('¿Dónde está Absolute Martian Manhunter?')).toBe('Absolute Martian Manhunter está en Caja 1 (trastero).'))
  it('dónde está un número', () => expect(r('donde esta el ultimate spider man 3')).toBe('Ultimate Spider-Man 3 está en Estantería 1.'))
  it('un número que no tengo', () => expect(r('¿dónde está martian manhunter 4?')).toContain('no lo tienes'))
  it('serie repartida', () => expect(r('¿en qué caja está Ultimate Spider-Man?')).toBe('Ultimate Spider-Man está repartido: tomos 1 y 2 en Caja 2 y tomo 3 en Estantería 1.'))
  it('qué hay en un sitio', () => expect(r('¿qué hay en la caja 1?')).toBe('En Caja 1 (trastero) hay 4 cómics: Absolute Martian Manhunter del 1 al 3 y 5.'))
  it('qué falta de una', () => expect(r('qué me falta para acabar absolute martian manhunter')).toBe('De Absolute Martian Manhunter te faltan 4 y 6. Acabarla te cuesta unos 6,26 €.'))
  it('qué falta en general', () => expect(r('¿qué me falta?')).toContain('más cerca de acabar es Absolute Martian Manhunter'))
  it('pedido con dinero', () => { const x = responde('¿qué compro con 20 euros?', d); expect(x.presupuesto).toBe(2000); expect(x.pedido!.total).toBeLessThanOrEqual(2000) })
  it('no confunde el dinero con un número de tomo ni con una caja', () => expect(responde('qué pido este mes con 1 euro', d).texto).toContain('no llega'))
  it('algo que no conoce', () => expect(r('dónde está Mortadelo')).toContain('No sé de qué cómic'))
  it('sin sitio', () => expect(r('¿qué no tiene sitio?')).toBe('Todo tiene su sitio.'))
  it('sin cómics', () => expect(responde('hola', { obras: [], tomos: [], sitios: [] }).texto).toContain('Todavía no'))
})

describe('pedido', () => {
  it('prefiere cerrar una colección', () => {
    const p = preparaPedido(d, 700)
    expect(p.compras).toHaveLength(1); expect(p.compras[0]).toMatchObject({ cierra: true, numeros: [4, 6], precio: 626 })
  })
  it('nunca se pasa y aprovecha el resto', () => {
    for (const e of [0, 312, 313, 1000, 2000, 5000]) expect(preparaPedido(d, e).total).toBeLessThanOrEqual(e)
    expect(preparaPedido(d, 1100).total).toBe(1026)
  })
  it('compra en orden dentro de la serie', () => expect(preparaPedido({ ...d, obras: [d.obras[1]] }, 900).compras[0].numeros).toEqual([4, 5]))
  it('avisa de lo que no tiene precio', () => expect(preparaPedido({ ...d, obras: [obra('q', 'Q', 3)] }, 2000).sinPrecio).toHaveLength(1))
})
