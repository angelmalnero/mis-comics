import { normaliza } from './texto'
import type { Datos, Formato, Obra } from './tipos'

/** Cómo está hecho el cómic. `grueso` es cuánto abulta frente a una tapa dura normal. */
export const FORMATOS: Record<Formato, { nombre: string; grueso: number; dicho: RegExp }> = {
  grapa: { nombre: 'Grapa', grueso: 0.25, dicho: /\bgrapas?\b/ },
  fina: { nombre: 'Tapa blanda fina', grueso: 0.5, dicho: /\bfin[ao]s?\b/ },
  blanda: { nombre: 'Tapa blanda', grueso: 0.8, dicho: /\bblandas?\b(?! fin[ao])/ },
  dura: { nombre: 'Tapa dura', grueso: 1, dicho: /\bduras?\b/ },
  omnibus: { nombre: 'Omnibus', grueso: 1.6, dicho: /\bomnibus\b/ },
}
export const LISTA_FORMATOS = Object.keys(FORMATOS) as Formato[]

/** Líneas de Marvel en España. El formato solo va en las que siempre salen igual; las demás han tenido varios. */
export const EDICIONES: { nombre: string; formato?: Formato }[] = [
  { nombre: '100% Marvel' }, { nombre: '100% Marvel HC', formato: 'dura' }, { nombre: 'Biblioteca Marvel' }, { nombre: 'Marvel Deluxe' }, { nombre: 'Marvel Gold' }, { nombre: 'Marvel Héroes' },
  { nombre: 'Marvel Integral' }, { nombre: 'Marvel Limited Edition' }, { nombre: 'Marvel Must-Have', formato: 'dura' }, { nombre: 'Marvel Now! Deluxe' }, { nombre: 'Marvel Pocket' }, { nombre: 'Marvel Premiere' }, { nombre: 'Marvel Saga' },
]

type Con = Pick<Obra, 'formato' | 'edicion'>
/** "Marvel Must-Have, tapa dura". Vacío si no se ha dicho. */
export const describe = (o: Con) => {
  const f = o.formato && FORMATOS[o.formato].nombre
  return o.edicion && f ? `${o.edicion}, ${f.toLowerCase()}` : o.edicion || f || ''
}
export const grosor = (o: Con, base: number) => Math.max(3, Math.round(base * (o.formato ? FORMATOS[o.formato].grueso : 1)))

/** Lo que el propio título dice de la edición, para proponerlo. */
export function adivina(titulo: string): Con {
  const t = ` ${normaliza(titulo.replace(/[.,:]/g, ' '))} `, e = [...EDICIONES].sort((a, b) => b.nombre.length - a.nombre.length).find(x => t.includes(` ${normaliza(x.nombre)} `))
  return { edicion: e?.nombre, formato: / omnibus /.test(t) ? 'omnibus' : e?.formato }
}

/** Las que ya tienes con ese título, en cualquier edición. */
export const mismoTitulo = (obras: Obra[], titulo: string) => (titulo.trim() ? obras.filter(o => normaliza(o.titulo) === normaliza(titulo)) : [])

/** A cuál de ellas se añade: la de la misma edición o, si no, una de la que no se sabe. undefined es que es otra distinta. */
export function laMisma(iguales: Obra[], v: Con): Obra | undefined {
  if (!v.formato && !v.edicion) return iguales[0]
  const cuadra = (a?: string, b?: string) => !a || !b || a === b
  const l = iguales.filter(o => cuadra(o.formato, v.formato) && cuadra(o.edicion, v.edicion)), sabe = (o: Obra) => +(o.formato === v.formato) + +(o.edicion === v.edicion)
  return l.sort((a, b) => sabe(b) - sabe(a))[0]
}

/** Si dos comparten título, cada una lleva su edición detrás para no confundirlas. Solo para enseñar, no para guardar. */
export function conNombres(d: Datos): Datos {
  const veces = new Map<string, number>()
  for (const o of d.obras) veces.set(normaliza(o.titulo), (veces.get(normaliza(o.titulo)) ?? 0) + 1)
  return { ...d, obras: d.obras.map(o => (veces.get(normaliza(o.titulo))! > 1 && describe(o) ? { ...o, titulo: `${o.titulo} (${describe(o).toLowerCase()})` } : o)) }
}

/** Si en la frase se nombra su formato o su edición. */
export const nombrada = (frase: string, o: Con) => {
  const p = ` ${normaliza(frase.replace(/[.,:]/g, ' '))} `, e = o.edicion && normaliza(o.edicion).replace(/\bmarvel\b/g, ' ').trim()
  return !!(o.formato && FORMATOS[o.formato].dicho.test(p)) || !!(e && p.includes(` ${e} `))
}

/** Filtro de la colección: un formato, "e:" y una edición, "sin" lo que no se sabe, o vacío para todo. */
export const pasaFiltro = (o: Con, filtro: string) =>
  !filtro || (filtro === 'sin' ? !o.formato : filtro.startsWith('e:') ? o.edicion === filtro.slice(2) : o.formato === filtro)
