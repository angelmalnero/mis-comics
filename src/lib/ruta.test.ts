import { expect, it } from 'vitest'
import { camino, enComun, partes } from './ruta'
import { esPared } from './pared'

it('lo que crece de una pantalla a otra', () => {
  expect(enComun(partes('#/'), partes('#/sitio/a'))).toBe('sitio:a')
  expect(enComun(partes('#/sitio/a'), partes('#/'))).toBe('sitio:a')
  expect(enComun(partes('#/sitio/a'), partes('#/obra/x/3'))).toBe('obra:x')
  expect(enComun(partes('#/obra/x/3'), partes('#/sitio/a'))).toBe('obra:x')
  expect(enComun(partes('#/obra/x/3'), partes('#/obra/x/4'))).toBeUndefined()
  expect(enComun(partes('#/'), partes('#/lista'))).toBeUndefined()
  expect(enComun(partes('#/'), partes('#/sala/sal%C3%B3n'))).toBe('sala:salón'); expect(enComun(partes('#/sala/sal%C3%B3n'), partes('#/sitio/a/decorar'))).toBe('sitio:a')
})
it('al volver, la pantalla sale donde estaba', () => {
  const c = camino('#/')
  expect(c.va('#/sitio/a', 500)).toEqual({ vuelve: false, y: 0 })
  expect(c.va('#/obra/x', 80)).toEqual({ vuelve: false, y: 0 })
  expect(c.va('#/sitio/a', 20)).toEqual({ vuelve: true, y: 80 })
  expect(c.va('#/', 0)).toEqual({ vuelve: true, y: 500 })
  expect(c.va('#/lista', 10)).toEqual({ vuelve: false, y: 0 })
})
it('solo hay las paredes que hay', () => { expect(esPared('niebla')).toBe(true); expect(esPared('toString')).toBe(false); expect(esPared(null)).toBe(false) })
