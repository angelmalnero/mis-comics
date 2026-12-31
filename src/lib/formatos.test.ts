import { describe as grupo, expect, it } from 'vitest'
import { adivina, conNombres, describe, grosor, laMisma, mismoTitulo, pasaFiltro } from './formatos'
import { responde } from './preguntas'
import { idTomo, type Datos, type Obra } from './tipos'

const obra = (id: string, x: Partial<Obra> = {}): Obra => ({ id, titulo: 'Daredevil', tipo: 'serie', estado: 'cerrada', total: 3, autores: '', editorial: '', color: '#000', creado: 0, tocado: 0, ...x })
const grapa = obra('g', { formato: 'grapa' }), omni = obra('o', { formato: 'omnibus' }), nada = obra('n')
const t = (obraId: string, numero: number, sitioId?: string) => ({ id: idTomo(obraId, numero), obraId, numero, loTengo: true, sitioId })

grupo('formatos y ediciones', () => {
  it('se dicen claro', () => { expect(describe({ formato: 'dura', edicion: 'Marvel Must-Have' })).toBe('Marvel Must-Have, tapa dura'); expect(describe(grapa)).toBe('Grapa'); expect(describe({})).toBe('') })
  it('un omnibus abulta más que una grapa, y sin formato todo sigue igual', () => { expect(grosor(omni, 20)).toBeGreaterThan(grosor(grapa, 20)); expect(grosor(nada, 20)).toBe(20) })
  it('propone lo que dice el título', () => {
    expect(adivina('Reedición marvel must have el asombroso spiderman')).toEqual({ edicion: 'Marvel Must-Have', formato: 'dura' }); expect(adivina('100% Marvel HC. Daredevil: Amarillo').edicion).toBe('100% Marvel HC')
    expect(adivina('Marvel Omnibus Daredevil').formato).toBe('omnibus'); expect(adivina('Gantz')).toEqual({ edicion: undefined, formato: undefined })
  })
  it('el mismo título en otra edición es otro cómic', () => {
    const l = mismoTitulo([grapa, omni, obra('x', { titulo: 'Otro' })], 'daredevil'); expect(l.length).toBe(2)
    expect(laMisma(l, { formato: 'omnibus' })).toBe(omni); expect(laMisma(l, { formato: 'dura' })).toBeUndefined(); expect(laMisma(l, {})).toBe(grapa)
    expect(laMisma([nada, grapa], { formato: 'grapa' })).toBe(grapa); expect(laMisma([nada], { formato: 'grapa' })).toBe(nada); expect(laMisma([], {})).toBeUndefined()
  })
  it('filtra', () => { expect([grapa, omni, nada].filter(o => pasaFiltro(o, 'grapa'))).toEqual([grapa]); expect([grapa, nada].filter(o => pasaFiltro(o, 'sin'))).toEqual([nada]); expect(pasaFiltro({ edicion: 'Marvel Saga' }, 'e:Marvel Saga')).toBe(true); expect(pasaFiltro(nada, '')).toBe(true) })
  it('Tomo distingue ediciones', () => {
    const d: Datos = { obras: [grapa, omni], tomos: [t('g', 1, 'c'), t('g', 2, 'c'), t('o', 1, 'e')], sitios: [{ id: 'c', nombre: 'Caja 1', tipo: 'carton', donde: '', creado: 0 }, { id: 'e', nombre: 'Balda alta', tipo: 'madera', donde: '', creado: 1 }] }
    expect(conNombres(d).obras.map(o => o.titulo)).toEqual(['Daredevil (grapa)', 'Daredevil (omnibus)']); expect(d.obras[0].titulo).toBe('Daredevil')
    expect(responde('¿dónde está el omnibus de Daredevil?', d)).toMatchObject({ texto: 'Daredevil (omnibus) está en Balda alta.', obra: { id: 'o' } })
    expect(responde('¿dónde está Daredevil?', d).texto).toBe('Daredevil (grapa) está en Caja 1. Daredevil (omnibus) está en Balda alta.')
    expect(responde('¿qué me falta de Daredevil en grapa?', d).texto).toContain('te falta el 3'); expect(responde('¿cuántas grapas tengo?', d).texto).toBe('En grapa tienes 2 cómics.')
  })
})
