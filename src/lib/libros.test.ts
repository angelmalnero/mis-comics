import 'fake-indexeddb/auto'
import { expect, it, vi } from 'vitest'
import { cambiaTomos, db, ponHalladas } from './db'
import { claseIsbn, isbnValido, paraLaSerie, parteTitulo, portadasDe, sinPortada } from './libros'
import type { Obra, Tomo } from './tipos'

it('separa el número del título', () => {
  expect(parteTitulo('Faro Norte 7')).toEqual({ titulo: 'Faro Norte', numero: 7 })
  expect(parteTitulo('Faro Norte, vol. 3')).toEqual({ titulo: 'Faro Norte', numero: 3 })
  expect(parteTitulo('El mundo que vendrá. 6 de 6')).toEqual({ titulo: 'El mundo que vendrá', numero: 6 })
  expect(parteTitulo('Marea Negra')).toEqual({ titulo: 'Marea Negra' })
  expect(parteTitulo('Batman 1989')).toEqual({ titulo: 'Batman 1989' })
})
it('comprueba el ISBN', () => { expect(isbnValido('978-0-14-032872-1')).toBe(true); expect(isbnValido('9780140328722')).toBe(false); expect(isbnValido('123')).toBe(false) })
it('distingue un ISBN del código de una grapa', () => {
  expect(claseIsbn('978-84-1101-598-1')).toBe('bien'); expect(claseIsbn('977308160000100006')).toBe('grapa'); expect(claseIsbn(' ')).toBe('vacio'); expect(claseIsbn('97884110')).toBe('mal')
})
it('busca los tomos que se ven sin portada', () => {
  const t = (numero: number, x = {}) => ({ id: `a:${numero}`, obraId: 'a', numero, loTengo: true, ...x }) as Tomo, l = [t(3), t(1), t(2, { portada: 'x' }), t(4, { loTengo: false }), t(5, { obraId: 'b' })]
  expect(sinPortada({ id: 'a' } as Obra, l).map(x => x.numero)).toEqual([1, 3]); expect(sinPortada({ id: 'a', portada: 'x' } as Obra, l).map(x => x.numero)).toEqual([3])
})
it('pregunta por muchos ISBN en pocas veces y distingue «no está» de «no contesta»', async () => {
  const f = vi.fn(async (_: string) => new Response(JSON.stringify({ 'ISBN:1': { title: 'Uno', cover: { large: 'https://covers.openlibrary.org/b/id/1-L.jpg' } }, 'ISBN:2': { title: 'Dos' } }))); vi.stubGlobal('fetch', f)
  const m = await portadasDe(['1', '2', '3', '1', ...Array.from({ length: 60 }, (_, i) => `x${i}`)])
  expect(f).toHaveBeenCalledTimes(2); expect(m!.get('1')!.url).toContain('1-L.jpg'); expect(m!.get('2')).toEqual({ titulo: 'Dos', url: undefined }); expect(m!.has('3')).toBe(false)
  vi.stubGlobal('fetch', async () => { throw new TypeError() }); expect(await portadasDe(['1'])).toBe(null); vi.unstubAllGlobals()
})
it('guarda ISBN y portadas sin tocar lo demás, y la serie estrena la del primero', async () => {
  const obra: Obra = { id: 'a', titulo: 'A', tipo: 'serie', estado: 'cerrada', total: 3, autores: '', editorial: '', color: '#000', creado: 1, tocado: 1 }, h = new Map([[3, { isbn: '33', portada: 'tres' }], [1, { isbn: '11' }], [2, { isbn: '22', portada: 'dos' }]])
  expect(paraLaSerie(obra, h)).toBe('dos'); expect(paraLaSerie({ ...obra, portada: 'ya' }, h)).toBeUndefined()
  await db.obras.add(obra); await cambiaTomos('a', [1, 2, 3], { loTengo: true, comentario: 'bueno' }); await ponHalladas('a', h, { portada: 'dos', color: '#111111' })
  expect(await db.obras.get('a')).toMatchObject({ portada: 'dos', color: '#111111' }); expect(await db.tomos.get('a:1')).toMatchObject({ isbn: '11', comentario: 'bueno' }); expect((await db.tomos.get('a:1'))!.portada).toBeUndefined(); expect(await db.tomos.get('a:3')).toMatchObject({ isbn: '33', portada: 'tres', loTengo: true })
})
