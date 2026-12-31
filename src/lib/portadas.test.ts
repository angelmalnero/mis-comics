import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { db, ponPortadas } from './db'
import { cambiaReparto, numeroDe, reparte, seSustituyen } from './portadas'
import type { Tomo } from './tipos'

const tomo = (numero: number, x: Partial<Tomo> = {}): [number, Tomo] => [numero, { id: `a:${numero}`, obraId: 'a', numero, loTengo: true, ...x }]

it('saca el número del nombre del archivo', () => {
  const n = (a: string, t = 'Faro Norte', total = 18) => numeroDe(a, t, total)
  expect(n('Faro Norte 03.jpg')).toBe(3); expect(n('faro_norte-12.webp')).toBe(12); expect(n('7.png')).toBe(7)
  expect(n('Tomo 4 (2019).jpg')).toBe(4); expect(n('Faro Norte nº 5 portada 2.jpg')).toBe(5); expect(n('vol.08.jpeg')).toBe(8); expect(n('T09.jpg')).toBe(9)
  expect(n('faro 3 de 18.jpg')).toBe(3); expect(n('faro 6 600x900.jpg')).toBe(6)
  expect(n('20th Century Boys 05.jpg', '20th Century Boys')).toBe(5); expect(n('20th Century Boys.jpg', '20th Century Boys')).toBe(null)
})
it('no se cree los números que no son de tomo', () => {
  const n = (a: string) => numeroDe(a, 'Faro Norte', 18)
  for (const a of ['IMG_0012.jpg', 'IMG-20240512-WA0003.jpg', 'PXL_20240512_101112.jpg', 'DSC00012.JPG', 'WhatsApp Image 2024-05-12 at 10.11.12.jpeg', '9788412345678.jpg', '1000012345.jpg', 'descarga (3).jpg', 'portada.jpg', 'faro 0.jpg', 'faro 99.jpg']) expect(n(a), a).toBe(null)
})
it('reparte por nombre y el resto por orden, sin pisar mientras haya hueco', () => {
  const t = new Map([tomo(1, { portada: 'x' }), tomo(2), tomo(3), tomo(5)])
  expect(reparte(['a.jpg', 'b.jpg', '3.jpg', 'c.jpg', 'd.jpg', 'e.jpg'], 'Faro', 5, t)).toEqual([2, 5, 3, 4, 1, null])
  expect(reparte(['3.jpg', 'faro 3.jpg'], 'Faro', 5, t)).toEqual([3, 2])
})
it('al cambiar una foto a un tomo ocupado, se intercambian', () => {
  expect(cambiaReparto([1, 2, null], 0, 2)).toEqual([2, 1, null]); expect(cambiaReparto([1, 2, null], 2, 1)).toEqual([null, 2, 1])
  expect(cambiaReparto([1, null, null], 0, null)).toEqual([null, null, null])
})
it('dice qué portadas se van a perder', () => {
  expect(seSustituyen([3, null, 1, 2], new Map([tomo(1, { portada: 'x' }), tomo(2), tomo(3, { portada: 'y' })]))).toEqual([1, 3])
})
it('guardar varias conserva lo demás de cada tomo y no marca como tuyos los que faltan', async () => {
  await db.obras.add({ id: 'a', titulo: 'A', tipo: 'serie', estado: 'cerrada', total: 3, autores: '', editorial: '', color: '#000', creado: 1, tocado: 1 })
  await db.tomos.add({ ...tomo(1)[1], comentario: 'bueno' })
  await ponPortadas('a', new Map([[1, 'data:uno'], [2, 'data:dos']]))
  expect(await db.tomos.get('a:1')).toMatchObject({ portada: 'data:uno', comentario: 'bueno', loTengo: true }); expect(await db.tomos.get('a:2')).toMatchObject({ portada: 'data:dos', loTengo: false })
})
