import { expect, it } from 'vitest'
import { ZOOM, amplia, gesto, inicial, limita, mueve, tecla, trasPortada, type Hueco } from './encuadre'
import type { Encuadre, Obra } from './tipos'

const movil: Hueco = { ancho: 350, alto: 200 }, pc: Hueco = { ancho: 1200, alto: 250 }
/** Esquina y tamaño de la imagen en píxeles */
const caja = (e: Encuadre, h: Hueco) => { const w = e.zoom * Math.max(h.ancho, h.alto / e.forma), a = w * e.forma; return { x: h.ancho / 2 - e.x * w, y: h.alto / 2 - e.y * a, w, a } }
const tapa = (e: Encuadre, h: Hueco) => { const c = caja(e, h); expect(c.x).toBeLessThan(0.001); expect(c.y).toBeLessThan(0.001); expect(c.x + c.w).toBeGreaterThan(h.ancho - 0.001); expect(c.y + c.a).toBeGreaterThan(h.alto - 0.001) }

it('empieza donde se veía sin encuadre', () => {
  for (const h of [movil, pc]) { const c = caja(inicial(1.5, h, false), h); expect(c.x).toBeCloseTo(0); expect(c.y).toBeCloseTo(-0.38 * h.ancho); expect(c.w).toBe(h.ancho) }
})
it('por mucho que se mueva o se aleje no quedan huecos, en ninguna pantalla', () => {
  for (const forma of [1.5, 0.28, 1]) for (const h of [movil, pc, { ancho: 300, alto: 900 }]) {
    const e = amplia(inicial(forma, h, false), 2, h)
    for (const [x, y] of [[9999, 9999], [-9999, -9999], [9999, -9999]]) tapa(mueve(e, x, y, h), h)
    tapa(amplia(mueve(e, 9999, 9999, h), 0.01, h), h); expect(amplia(e, 99, h).zoom).toBe(ZOOM)
  }
})
it('la imagen sigue al dedo', () => {
  const e = limita({ x: 0.5, y: 0.5, zoom: 3, forma: 1.5 }, movil), a = caja(e, movil), b = caja(mueve(e, 20, -15, movil), movil)
  expect(b.x - a.x).toBeCloseTo(20); expect(b.y - a.y).toBeCloseTo(-15)
})
it('al ampliar no se mueve el punto que hay debajo', () => {
  const e = limita({ x: 0.5, y: 0.5, zoom: 2, forma: 1.5 }, movil), p = { x: 80, y: 60 }, bajo = (q: Encuadre) => { const c = caja(q, movil); return [(p.x - c.x) / c.w, (p.y - c.y) / c.a] }
  const [x, y] = bajo(e), [u, v] = bajo(amplia(e, 1.7, movil, p)); expect(u).toBeCloseTo(x); expect(v).toBeCloseTo(y)
})
it('dos dedos que se separan amplían; juntos solo mueven', () => {
  const e = limita({ x: 0.5, y: 0.5, zoom: 2, forma: 1.5 }, movil)
  expect(gesto(e, [{ x: 100, y: 100 }, { x: 200, y: 100 }], [{ x: 75, y: 100 }, { x: 225, y: 100 }], movil).zoom).toBeCloseTo(3)
  expect(gesto(e, [{ x: 100, y: 100 }, { x: 200, y: 100 }], [{ x: 110, y: 100 }, { x: 210, y: 100 }], movil).zoom).toBeCloseTo(2)
})
it('con el teclado también', () => {
  const e = limita({ x: 0.5, y: 0.5, zoom: 2, forma: 1.5 }, movil)
  expect(tecla(e, 'ArrowRight', movil)!.x).toBeGreaterThan(e.x); expect(tecla(e, 'ArrowUp', movil)!.y).toBeLessThan(e.y); expect(tecla(e, '+', movil)!.zoom).toBeGreaterThan(2); expect(tecla(e, '-', movil)!.zoom).toBeLessThan(2); expect(tecla(e, 'Tab', movil)).toBeUndefined()
})
it('al cambiar la portada se olvida, salvo que mande el panorama', () => {
  const encuadre = { x: 0.5, y: 0.5, zoom: 2, forma: 1.5 }, o = { portada: 'a', encuadre } as Obra
  expect(trasPortada(o, 'a')).toBe(encuadre); expect(trasPortada(o, 'b')).toBeUndefined(); expect(trasPortada({ ...o, panorama: 'p' }, 'b')).toBe(encuadre)
})
