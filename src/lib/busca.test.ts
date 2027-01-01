import { expect, it } from 'vitest'
import { busca } from './busca'
import type { Datos, Obra, Sitio, Tomo } from './tipos'

const o = (id: string, titulo: string, tipo: Obra['tipo'] = 'serie') => ({ id, titulo, tipo, autores: id === 'f' ? 'Irene Valdés' : '', editorial: '' }) as Obra
const t = (obraId: string, numero: number, sitioId?: string) => ({ id: `${obraId}:${numero}`, obraId, numero, loTengo: true, sitioId }) as Tomo
const d: Datos = { obras: [o('m', 'El Faro'), o('f', 'Faro Norte'), o('b', 'Blade Runner 2049'), o('u', 'Único', 'unico')], tomos: [t('f', 1, 's'), t('f', 2, 's'), t('f', 3), t('b', 1, 's'), t('u', 1, 's')], sitios: [{ id: 's', nombre: 'Caja 1', donde: 'trastero' } as Sitio] }
const ids = (q: string) => busca(d, q).map(x => x.obra.id)

it('sin mirar tildes ni mayúsculas, y por autor', () => { expect(ids('UNICO')).toEqual(['u']); expect(ids('valdes')).toEqual(['f']); expect(ids('  ')).toEqual([]); expect(ids('zzz')).toEqual([]) })
it('primero los que empiezan así', () => expect(ids('faro')).toEqual(['f', 'm']))
it('dice dónde está cada parte', () => expect(busca(d, 'faro norte')[0].donde.map(x => x.texto)).toEqual(['1 y 2: Caja 1, trastero', '3: Sin colocar']))
it('con número, solo ese tomo', () => {
  expect(busca(d, 'faro norte 2')[0]).toMatchObject({ numero: 2, donde: [{ texto: 'Caja 1, trastero' }] })
  expect(busca(d, 'faro norte 9')[0].donde).toEqual([{ texto: 'Te falta el 9' }])
})
it('un título que acaba en número se encuentra entero', () => expect(busca(d, 'runner 2049')[0]).toMatchObject({ obra: { id: 'b' }, numero: undefined }))
