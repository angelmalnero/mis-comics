import { expect, it } from 'vitest'
import { escribeRangos, leeRangos } from './texto'

it('escribe los números como se leen', () => {
  expect(escribeRangos([8, 2, 1, 3, 3])).toBe('1-3, 8')
  expect(escribeRangos([4, 5])).toBe('4-5'); expect(escribeRangos([])).toBe('')
  const n = [1, 2, 3, 7, 9, 10, 40]; expect(leeRangos(escribeRangos(n))).toEqual(n)
})
