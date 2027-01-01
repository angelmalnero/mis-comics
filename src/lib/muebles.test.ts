import { describe, expect, it } from 'vitest'
import { ADORNOS, ANCHO, CARA, altoDe, coloca, conAdorno, enCaja, escala, piezasDe, porDonde, tipoDe, type Pieza } from './muebles'
import type { Adorno, Datos, Obra, Sitio, Tomo } from './tipos'

const serie = (id: string, n: number, formato?: Obra['formato']): Pieza[] => Array.from({ length: n }, (_, i) => ({ obra: { id, titulo: id, formato } as Obra, tomo: { id: `${id}:${i + 1}`, obraId: id, numero: i + 1, loTengo: true } as Tomo }))
const ids = (n: ReturnType<typeof coloca>) => n.flat().map(c => c.pieza.tomo.id)

describe('coloca', () => {
  it('vacío, enseña tres baldas', () => expect(coloca([], { tipo: 'madera' })).toEqual([[], [], []]))
  it('pone todos, en orden y sin salirse', () => {
    const p = [...serie('a', 40), ...serie('b', 30, 'grapa'), ...serie('c', 3, 'omnibus')]
    for (const tipo of ['madera', 'cubos', 'vitrina', 'expositor'] as const) {
      const n = coloca(p, { tipo })
      expect(ids(n)).toEqual(p.map(x => x.tomo.id))
      for (const c of n.flat()) { expect(c.x).toBeGreaterThanOrEqual(2); expect(c.x + c.w).toBeLessThanOrEqual(ANCHO - 2) }
    }
  })
  it('las grapas van de frente y lo demás de canto, salvo en vitrinas', () => {
    const p = [...serie('a', 1), ...serie('b', 1, 'grapa')]
    expect(coloca(p, { tipo: 'madera' })[0].map(c => c.de)).toEqual(['canto', 'cara'])
    expect(coloca(p, { tipo: 'vitrina' })[0].map(c => c.de)).toEqual(['cara', 'cara'])
  })
  it('de cada grapa asoma su portada', () => {
    const [b] = coloca(serie('b', 5, 'grapa'), { tipo: 'madera' })
    b.slice(1).forEach((c, i) => expect(c.x - b[i].x).toBeGreaterThan(2))
  })
  it('un omnibus es más gordo', () => expect(coloca(serie('a', 1, 'omnibus'), { tipo: 'madera' })[0][0].w).toBeGreaterThan(coloca(serie('a', 1, 'blanda'), { tipo: 'madera' })[0][0].w))
  it('los adornos apartan los cómics y no se pierde ninguno', () => {
    const adornos: Adorno[] = [{ que: 'planta', balda: 1, lado: 'izquierda' }, { que: 'robot', balda: 1, lado: 'centro' }, { que: 'globo', balda: 2, lado: 'derecha' }], p = serie('a', 60)
    const n = coloca(p, { tipo: 'negra', adornos })
    expect(ids(n)).toHaveLength(60)
    for (const c of n[0]) expect(c.x >= 2 + ADORNOS.planta.sitio).toBe(true)
    for (const c of n[0]) expect(c.x + c.w <= 30 - 6 || c.x >= 30 + 6).toBe(true)
  })
  it('hay balda para cada adorno, y el máximo la respeta', () => {
    expect(coloca([], { tipo: 'madera', adornos: [{ que: 'dado', balda: 5, lado: 'centro' }] })).toHaveLength(5)
    expect(coloca(serie('a', 900), { tipo: 'madera' }, { max: 4 })).toHaveLength(4)
  })
  it('balda llena de adornos: los cómics pasan a la siguiente', () => {
    const adornos = (['izquierda', 'centro', 'derecha'] as const).map(lado => ({ que: 'planta', balda: 1, lado })), n = coloca(serie('b', 2, 'grapa'), { tipo: 'madera', adornos })
    expect(n[0]).toHaveLength(0); expect(n[1]).toHaveLength(2)
  })
})

it('en un hueco solo cabe un adorno', () => {
  const a = conAdorno(undefined, 1, 'centro', 'robot'), b = conAdorno(a, 1, 'centro', 'dado')
  expect(b).toEqual([{ que: 'dado', balda: 1, lado: 'centro' }]); expect(conAdorno(b, 1, 'centro')).toEqual([])
})
it('en la caja, el primero queda delante y los de detrás asoman', () => {
  const c = enCaja(serie('a', 50), 'larga'), ult = c.at(-1)!
  expect(c).toHaveLength(16); expect(ult.pieza.tomo.numero).toBe(1); expect(ult.w).toBeLessThanOrEqual(CARA)
  c.slice(1).forEach((x, i) => expect(x.y + x.h).toBeLessThan(c[i].y + c[i].h))
  expect(enCaja([], 'carton')).toEqual([])
})
it('un tipo desconocido se ve como una librería', () => { expect(tipoDe('futuro')).toBe('madera'); expect(tipoDe('carton')).toBe('carton') })
it('agrupa por parte de la casa sin mirar mayúsculas', () => {
  const s = (id: string, donde: string) => ({ id, donde }) as Sitio
  expect(porDonde([s('1', 'Salón'), s('2', ''), s('3', 'salón ')]).map(g => [g.donde, g.sitios.map(x => x.id)])).toEqual([['Salón', ['1', '3']], ['', ['2']]])
})
it('solo cuenta los que tienes y están ahí', () => {
  const o = { id: 'a' } as Obra, t = (numero: number, loTengo: boolean, sitioId?: string) => ({ id: `a:${numero}`, obraId: 'a', numero, loTengo, sitioId }) as Tomo
  expect(piezasDe({ obras: [o], tomos: [t(3, true, 's'), t(1, true, 's'), t(2, false, 's'), t(4, true)], sitios: [] } as Datos, 's').map(p => p.tomo.numero)).toEqual([1, 3])
})

it('la habitación cabe entera: lo más alto manda', () => {
  const adornos = [{ que: 'villano', balda: 0, lado: 'centro' as const }]
  expect(altoDe({ tipo: 'negra' })).toBe(105); expect(altoDe({ tipo: 'negra', adornos })).toBe(121.5); expect(altoDe({ tipo: 'carton' })).toBe(42)
  // Un adorno en la quinta balda la enseña, así que el mueble crece; uno que no se conoce no estorba
  expect(altoDe({ tipo: 'roble' as never, adornos: [{ que: 'globo', balda: 5, lado: 'centro' }, { que: 'de-otra-version', balda: 0, lado: 'centro' }] })).toBe(169)
  const e = escala(360, 480, 137); expect(e * 137).toBeLessThanOrEqual(481); expect(escala(1280, 2000, 60)).toBe(7.5); expect(escala(360, 200, 137)).toBe(2.4)
})
