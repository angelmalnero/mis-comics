import { cuantos, dondeEsta, estadoDe, faltan, tengo } from './faltan'
import { FORMATOS, LISTA_FORMATOS, conNombres, nombrada } from './formatos'
import { preparaPedido, type Pedido } from './pedido'
import { encuentra, euros, lista, normaliza, rangos } from './texto'
import type { Datos, Obra, Sitio } from './tipos'

export type Respuesta = { texto: string; obra?: Obra; sitio?: Sitio; pedido?: Pedido; presupuesto?: number; numero?: number }

const nombreSitio = (s: Sitio) => (s.donde ? `${s.nombre} (${s.donde})` : s.nombre)
const plural = (n: number, uno: string, varios: string) => (n === 1 ? `${n} ${uno}` : `${n} ${varios}`)

export function donde(obra: Obra, d: Datos, numero?: number): Respuesta {
  const mios = tengo(obra, d.tomos)
  if (!mios.length) return { texto: `No tienes ningún tomo de ${obra.titulo}.`, obra }
  const grupos = dondeEsta(obra, d)
  if (numero !== undefined && obra.tipo === 'serie') {
    if (!mios.includes(numero)) return { texto: `El ${numero} de ${obra.titulo} no lo tienes.`, obra, numero }
    const g = grupos.find(x => x.numeros.includes(numero))
    return g?.sitio
      ? { texto: `${obra.titulo} ${numero} está en ${nombreSitio(g.sitio)}.`, obra, sitio: g.sitio, numero }
      : { texto: `${obra.titulo} ${numero} lo tienes, pero no me has dicho dónde lo guardas.`, obra, numero }
  }
  const con = grupos.filter(g => g.sitio), sin = grupos.find(g => !g.sitio)
  if (!con.length) return { texto: `${obra.titulo} lo tienes, pero no me has dicho dónde lo guardas.`, obra }
  if (con.length === 1 && !sin) return { texto: `${obra.titulo} está en ${nombreSitio(con[0].sitio!)}.`, obra, sitio: con[0].sitio }
  const partes = con.map(g => `${g.numeros.length === 1 ? 'tomo' : 'tomos'} ${rangos(g.numeros)} en ${nombreSitio(g.sitio!)}`)
  return {
    texto: `${obra.titulo} está repartido: ${lista(partes)}.` + (sin ? ` Sin sitio apuntado: ${rangos(sin.numeros)}.` : ''),
    obra, sitio: con.length === 1 ? con[0].sitio : undefined,
  }
}

function queFalta(obra: Obra, d: Datos): Respuesta {
  if (obra.tipo === 'unico') return { texto: tengo(obra, d.tomos).length ? `${obra.titulo} es un tomo único y ya lo tienes.` : `${obra.titulo} es un tomo único y aún no lo tienes.`, obra }
  if (obra.total === null) return { texto: `No sé cuántos tomos tiene ${obra.titulo}. Ponlo en su ficha y te digo cuáles te faltan.`, obra }
  const f = faltan(obra, d.tomos)
  if (!f.length) return { texto: obra.estado === 'abierta' ? `De ${obra.titulo} estás al día.` : `De ${obra.titulo} no te falta nada, la tienes completa.`, obra }
  const precios = f.map(n => d.tomos.find(t => t.obraId === obra.id && t.numero === n)?.precio ?? obra.precio)
  const coste = precios.every(p => p !== undefined) ? ` Acabarla te cuesta unos ${euros(precios.reduce((a, b) => a! + b!, 0)!)}.` : ''
  return { texto: `De ${obra.titulo} te ${f.length === 1 ? 'falta el' : 'faltan'} ${rangos(f)}.${coste}`, obra }
}

function queHay(sitio: Sitio, d: Datos): Respuesta {
  const partes = d.obras.map(o => ({ o, n: d.tomos.filter(t => t.obraId === o.id && t.loTengo && t.sitioId === sitio.id).map(t => t.numero) })).filter(x => x.n.length)
  if (!partes.length) return { texto: `${sitio.nombre} está vacío.`, sitio }
  const total = partes.reduce((s, x) => s + x.n.length, 0)
  return { texto: `En ${nombreSitio(sitio)} hay ${plural(total, 'cómic', 'cómics')}: ${lista(partes.map(x => (x.o.tipo === 'unico' ? x.o.titulo : `${x.o.titulo} ${rangos(x.n)}`)))}.`, sitio }
}

export function pide(d: Datos, presupuesto: number): Respuesta {
  const pedido = preparaPedido(d, presupuesto)
  if (!pedido.compras.length) {
    if (pedido.sinPrecio.length) return { texto: `Me faltan precios. Pon lo que cuesta un tomo de ${lista(pedido.sinPrecio.slice(0, 3).map(o => o.titulo))} y te preparo el pedido.`, obra: pedido.sinPrecio[0] }
    const f = d.obras.some(o => faltan(o, d.tomos).length)
    return { texto: f ? `Con ${euros(presupuesto)} no llega para ninguno de los que te faltan.` : 'No te falta nada. Este mes ahorras.' }
  }
  return { texto: `Con ${euros(presupuesto)} yo pediría esto. Suma ${euros(pedido.total)}.`, pedido, presupuesto }
}

export const SUGERENCIAS = ['¿Qué pido este mes con 30 euros?', '¿Qué me falta?', '¿Qué no tiene sitio?', '¿Qué leo ahora?']

/** Entiende la pregunta con reglas sencillas: gratis, sin conexión y sin inventarse nada. */
export function responde(pregunta: string, datos: Datos): Respuesta {
  const titulos = new Map(datos.obras.map(o => [o.id, o.titulo])), d = conNombres(datos), frase = normaliza(pregunta)
  const una = encuentra(frase, datos.obras, o => o.titulo), iguales = una ? datos.obras.filter(o => normaliza(o.titulo) === normaliza(una.titulo)) : []
  if (iguales.length < 2) return contesta(pregunta, d, titulos)
  // El mismo título en varias ediciones: la que se nombra o, si no se dice, todas
  const dichas = iguales.filter(o => nombrada(frase, o)), van = dichas.length ? dichas : iguales
  const rs = van.map(o => contesta(pregunta, { ...d, obras: d.obras.filter(x => x.id === o.id || !iguales.some(i => i.id === x.id)) }, titulos))
  // Un pedido mira toda la colección, no un solo cómic
  if (rs[0].pedido) return contesta(pregunta, d, titulos)
  return rs.length === 1 ? rs[0] : { ...rs[0], texto: [...new Set(rs.map(r => r.texto))].join(' '), sitio: undefined }
}

function contesta(pregunta: string, d: Datos, titulos: Map<string, string>): Respuesta {
  const titulo = (o: Obra) => titulos.get(o.id) ?? o.titulo
  const p = normaliza(pregunta)
  if (!p) return { texto: 'Pregúntame dónde está un cómic, qué te falta o qué pedir este mes.' }
  if (!d.obras.length) return { texto: 'Todavía no tienes cómics apuntados. Añade el primero y te ayudo a encontrarlo.' }

  const dinero = p.match(/(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:euros?|eur|€|pavos)/)
  const sinDinero = dinero ? p.replace(dinero[0], ' ') : p
  const sitio = encuentra(sinDinero, d.sitios, s => s.nombre)
  const obra = encuentra(sinDinero, d.obras, titulo)
  const resto = obra ? normaliza(`${titulo(obra)} ${obra.edicion ?? ''}`).split(' ').reduce((s, w) => s.replace(new RegExp(`\\b${w}\\b`), ' '), sinDinero) : sinDinero
  const num = resto.match(/\b(\d{1,4})\b/)
  const numero = num ? +num[1] : undefined

  if (/\b(donde|encuentro|busco)\b|en que (caja|estanteria|sitio|balda|vitrina)|\bguard/.test(p) && obra) return donde(obra, d, numero)
  if (/sin (sitio|guardar|colocar)|no (tiene|tienen) sitio|por (guardar|colocar)/.test(p)) {
    const s = d.obras.map(o => ({ o, n: dondeEsta(o, d).find(g => !g.sitio)?.numeros ?? [] })).filter(x => x.n.length)
    return s.length ? { texto: `Sin sitio apuntado: ${lista(s.map(x => (x.o.tipo === 'unico' ? x.o.titulo : `${x.o.titulo} ${rangos(x.n)}`)))}.`, obra: s[0].o } : { texto: 'Todo tiene su sitio.' }
  }
  if (/\b(falta|faltan|acabar|completar|cerrar|terminar)\b/.test(p) && !dinero) {
    if (obra) return queFalta(obra, d)
    const s = d.obras.map(o => ({ o, f: faltan(o, d.tomos) })).filter(x => x.f.length).sort((a, b) => a.f.length - b.f.length)
    if (!s.length) return { texto: 'No te falta nada.' }
    return { texto: `La que tienes más cerca de acabar es ${s[0].o.titulo}: te ${s[0].f.length === 1 ? 'falta el' : 'faltan'} ${rangos(s[0].f)}.` + (s.length > 1 ? ` Después, ${lista(s.slice(1, 4).map(x => `${x.o.titulo} (${x.f.length})`))}.` : ''), obra: s[0].o }
  }
  if (dinero || /\b(pedido|pido|pedir|comprar?|compraria|presupuesto|pillo)\b/.test(p)) return pide(d, dinero ? Math.round(parseFloat(dinero[1].replace(',', '.')) * 100) : 3000)
  if (/\b(leo|leer|leido|leidos|pendientes?)\b/.test(p)) {
    const t = d.tomos.filter(x => x.loTengo && !x.leido && (!obra || x.obraId === obra.id)).sort((a, b) => a.numero - b.numero)
    if (!t.length) return { texto: 'Lo has leído todo. Toca comprar más.' }
    const o = d.obras.find(x => x.id === t[0].obraId)!, s = d.sitios.find(x => x.id === t[0].sitioId)
    return { texto: `Tienes ${plural(t.length, 'cómic', 'cómics')} sin leer. Yo cogería ${o.titulo}${o.tipo === 'serie' ? ` ${t[0].numero}` : ''}${s ? `, que está en ${nombreSitio(s)}` : ''}.`, obra: o, sitio: s, numero: t[0].numero }
  }
  if (/\bcuant/.test(p)) {
    if (sitio && !obra) return queHay(sitio, d)
    if (obra) return { texto: `${obra.titulo}: ${estadoDe(obra, d.tomos).texto.toLowerCase()}.`, obra }
    const f = LISTA_FORMATOS.find(x => FORMATOS[x].dicho.test(p))
    if (f) {
      const de = new Set(d.obras.filter(o => o.formato === f).map(o => o.id)), k = d.tomos.filter(t => t.loTengo && de.has(t.obraId)).length
      return { texto: k ? `En ${FORMATOS[f].nombre.toLowerCase()} tienes ${plural(k, 'cómic', 'cómics')}.` : `No me consta ninguno en ${FORMATOS[f].nombre.toLowerCase()}. El formato se pone en Editar.` }
    }
    const n = d.tomos.filter(t => t.loTengo).length
    return { texto: `Tienes ${plural(n, 'cómic', 'cómics')} de ${plural(d.obras.filter(o => tengo(o, d.tomos).length).length, 'título', 'títulos')}, repartidos en ${plural(d.sitios.length, 'sitio', 'sitios')}.` }
  }
  if (sitio && !obra) return queHay(sitio, d)
  if (obra) {
    if (/\btengo\b/.test(p) && numero !== undefined && obra.tipo === 'serie') {
      return tengo(obra, d.tomos).includes(numero) ? { texto: `Sí, el ${numero} lo tienes. ` + donde(obra, d, numero).texto, obra, numero } : { texto: `No, el ${numero} de ${obra.titulo} no lo tienes.${numero > cuantos(obra, d.tomos) ? ' Ni siquiera me consta que exista.' : ''}`, obra, numero }
    }
    const a = donde(obra, d, numero), b = queFalta(obra, d)
    return { ...a, texto: `${a.texto} ${b.texto}` }
  }
  return { texto: 'No sé de qué cómic o sitio me hablas. Prueba con su nombre, por ejemplo: «¿dónde está ' + d.obras[0].titulo + '?»' }
}
