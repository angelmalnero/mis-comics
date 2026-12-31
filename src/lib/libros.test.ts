import { expect, it } from 'vitest'
import { isbnValido, parteTitulo } from './libros'
it('separa el número del título', () => {
  expect(parteTitulo('Faro Norte 7')).toEqual({ titulo: 'Faro Norte', numero: 7 })
  expect(parteTitulo('Faro Norte, vol. 3')).toEqual({ titulo: 'Faro Norte', numero: 3 })
  expect(parteTitulo('El mundo que vendrá. 6 de 6')).toEqual({ titulo: 'El mundo que vendrá', numero: 6 })
  expect(parteTitulo('Marea Negra')).toEqual({ titulo: 'Marea Negra' })
  expect(parteTitulo('Batman 1989')).toEqual({ titulo: 'Batman 1989' })
})
it('comprueba el ISBN', () => { expect(isbnValido('978-0-14-032872-1')).toBe(true); expect(isbnValido('9780140328722')).toBe(false); expect(isbnValido('123')).toBe(false) })
