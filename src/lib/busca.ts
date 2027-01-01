import { dondeEsta } from './faltan'
import { describe } from './formatos'
import { normaliza, rangos } from './texto'
import type { Datos, Obra, Sitio } from './tipos'

export type Hallazgo = { obra: Obra; numero?: number; donde: { sitio?: Sitio; texto: string }[] }

/** Busca por título, autor o edición. Si al final va un número, busca ese tomo: «faro 3». */
export function busca(d: Datos, q: string, max = 8): Hallazgo[] {
  const t = normaliza(q).trim(), m = /^(.*\S)\s+(\d{1,3})$/.exec(t)
  if (!t) return []
  const hay = (que: string) => d.obras.filter(o => que.split(/\s+/).every(p => normaliza(`${o.titulo} ${describe(o)} ${o.autores} ${o.editorial}`).includes(p)))
  // Hay títulos que acaban en número: primero, tal cual
  let numero: number | undefined, l = hay(t)
  if (!l.length && m) { l = hay(m[1]); numero = +m[2] }
  const empieza = (o: Obra) => (normaliza(o.titulo).startsWith(m && numero ? m[1] : t) ? 0 : 1)
  return l.sort((a, b) => empieza(a) - empieza(b) || a.titulo.localeCompare(b.titulo, 'es')).slice(0, max).map(obra => {
    const n = obra.tipo === 'serie' ? numero : undefined, g = dondeEsta(obra, d).filter(x => n === undefined || x.numeros.includes(n))
    const cuales = (x: number[]) => (obra.tipo === 'unico' || n !== undefined ? '' : `${rangos(x)}: `)
    return { obra, numero: n, donde: g.length ? g.map(x => ({ sitio: x.sitio, texto: (g.length > 1 ? cuales(x.numeros) : '') + (x.sitio ? [x.sitio.nombre, x.sitio.donde].filter(Boolean).join(', ') : 'Sin colocar') })) : [{ texto: n !== undefined ? `Te falta el ${n}` : 'No tienes ninguno' }] }
  })
}
