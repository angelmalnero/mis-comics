import { expect, it } from 'vitest'
import { sobran, trato } from './sinred'

const B = 'https://mis-comics.yo.workers.dev/', t = (ruta: string, x = {}) => trato({ url: new URL(ruta, B).href, method: 'GET', mode: 'cors', ...x }, B)

it('lo de la API no se toca nunca', () => {
  for (const r of ['api/estado', 'api/coleccion', 'api/portadas/0', 'api', 'api/x.js?y=1']) { expect(t(r)).toBe('nada'); expect(t(r, { mode: 'navigate' })).toBe('nada') }
  expect(t('assets/x.js', { method: 'POST' })).toBe('nada'); expect(t('https://openlibrary.org/isbn/1')).toBe('nada')
})
it('la página va primero a internet y los archivos a lo guardado', () => {
  expect(t('', { mode: 'navigate' })).toBe('pagina'); expect(t('index.html', { mode: 'navigate' })).toBe('pagina'); expect(t('assets/index-abc.js')).toBe('archivo'); expect(t('icono.svg')).toBe('archivo')
  expect(t('apis.js')).toBe('archivo')
})
it('se borran las versiones viejas menos la anterior, y nada de otros', () => {
  expect(sobran(['otra-cosa', 'mis-comics-1', 'mis-comics-2', 'mis-comics-3'], 'mis-comics-3')).toEqual(['mis-comics-1']); expect(sobran(['mis-comics-1'], 'mis-comics-1')).toEqual([])
})
