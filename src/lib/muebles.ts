import type { Adorno, Datos, Obra, Sitio, TipoSitio, Tomo } from './tipos'

/** Todo en centímetros, igual que los dibujos de `arte/`: si cambia una medida aquí, hay que volver a hacerlos. */
export const ANCHO = 60, LADO = 2, LIBRE = 30, TABLA = 2, ZOCALO = 7, CARA = 17, ALTO = 26
export type Pieza = { obra: Obra; tomo: Tomo }
export type Cosa = { pieza: Pieza; de: 'canto' | 'cara'; x: number; w: number; h: number }

export const TIPOS_SITIO: Record<TipoSitio, { nombre: string; corto: string; caja?: { fondo: number; alto: number } }> = {
  madera: { nombre: 'Librería de roble', corto: 'Librería' },
  blanca: { nombre: 'Librería blanca', corto: 'Librería' },
  negra: { nombre: 'Librería negra', corto: 'Librería' },
  metal: { nombre: 'Estantería metálica', corto: 'Estantería' },
  cubos: { nombre: 'Módulos de cubos', corto: 'Módulos' },
  expositor: { nombre: 'Expositor de portadas', corto: 'Expositor' },
  vitrina: { nombre: 'Vitrina con luz', corto: 'Vitrina' },
  carton: { nombre: 'Caja de cartón', corto: 'Caja', caja: { fondo: 36, alto: 42 } },
  larga: { nombre: 'Caja larga de grapas', corto: 'Caja', caja: { fondo: 62, alto: 53 } },
  plastico: { nombre: 'Caja negra de plástico', corto: 'Caja', caja: { fondo: 40, alto: 44 } },
}
/** Un sitio creado en una versión más nueva puede traer un tipo que esta no conoce */
export const tipoDe = (t: string): TipoSitio => (t in TIPOS_SITIO ? (t as TipoSitio) : 'madera')

/** `sitio` es lo que ocupa en la balda; `w` y `h`, lo que mide su imagen, con la sombra */
export const ADORNOS: Record<string, { nombre: string; sitio: number; w: number; h: number }> = {
  heroe: { nombre: 'Héroe de vinilo', sitio: 9, w: 12, h: 14 }, villano: { nombre: 'Villano de vinilo', sitio: 9, w: 12, h: 16.5 },
  robot: { nombre: 'Robot de hojalata', sitio: 12, w: 14, h: 19 }, cohete: { nombre: 'Cohete', sitio: 12, w: 14, h: 25 },
  cactus: { nombre: 'Cactus', sitio: 10, w: 12, h: 19 }, planta: { nombre: 'Planta', sitio: 14, w: 18, h: 27 },
  lampara: { nombre: 'Lámpara', sitio: 13, w: 16, h: 16 }, globo: { nombre: 'Globo terráqueo', sitio: 13, w: 16, h: 18 },
  trofeo: { nombre: 'Trofeo', sitio: 13, w: 15, h: 16 }, taza: { nombre: 'Taza con lápices', sitio: 12, w: 16, h: 19.5 }, dado: { nombre: 'Dados', sitio: 13, w: 16, h: 7 },
}
export const LADOS = ['izquierda', 'centro', 'derecha'] as const

/** Centro de un hueco para adornos, desde el borde izquierdo del mueble. */
export function centroDe(a: Pick<Adorno, 'lado'> & { que?: string }, tipo: TipoSitio) {
  const s = (ADORNOS[a.que ?? ''] ?? { sitio: 13 }).sitio / 2
  return a.lado === 'izquierda' ? LADO + 1 + s : a.lado === 'derecha' ? ANCHO - LADO - 1 - s : tipo === 'cubos' ? ANCHO / 2 + 1.5 + s : ANCHO / 2
}

/** Pone un adorno en un hueco, o lo quita si no se dice cuál. En un hueco solo cabe uno. */
export const conAdorno = (l: Adorno[] = [], balda: number, lado: Adorno['lado'], que?: string): Adorno[] =>
  [...l.filter(a => a.balda !== balda || a.lado !== lado), ...(que ? [{ que, balda, lado }] : [])]

/** Trozos de balda que dejan libres los adornos y las separaciones. La balda 1 es la de arriba. */
function libres(tipo: TipoSitio, adornos: Adorno[], balda: number) {
  let l = tipo === 'cubos' ? [[LADO, ANCHO / 2 - 1], [ANCHO / 2 + 1, ANCHO - LADO]] : [[LADO, ANCHO - LADO]]
  for (const a of adornos.filter(x => x.balda === balda && ADORNOS[x.que])) {
    const c = centroDe(a, tipo), s = ADORNOS[a.que].sitio / 2 + .5
    l = l.flatMap(([x, y]) => (c + s <= x || c - s >= y ? [[x, y]] : [[x, c - s], [c + s, y]]))
  }
  return l.map(([x, y]) => [x + .6, y - .6]).filter(([x, y]) => y - x > 1)
}

const GRUESO = { grapa: 1, fina: 1.5, blanda: 2.1, dura: 2.9, omnibus: 5.4 }
/** Las grapas no tienen lomo que leer: van de frente, y en vitrinas y expositores va todo de frente. */
const deFrente = (o: Obra, tipo: TipoSitio) => tipo === 'vitrina' || tipo === 'expositor' || o.formato === 'grapa'

/**
 * Reparte los cómics por las baldas, en orden. De canto, uno al lado de otro. De frente, montados:
 * de cada uno asoma una tira de su portada y el último se ve entero.
 */
export function coloca(piezas: Pieza[], sitio: Pick<Sitio, 'tipo' | 'adornos'>, { min = 3, max = Infinity } = {}) {
  const tipo = tipoDe(sitio.tipo), adornos = sitio.adornos ?? [], niveles: Cosa[][] = []
  min = Math.max(min, ...adornos.map(a => a.balda)); max = Math.max(max, min)
  let trozos: number[][] = []
  const siguiente = () => { while (!trozos.length && niveles.length < max) { niveles.push([]); trozos = libres(tipo, adornos, niveles.length) } return trozos[0] }
  let i = 0
  while (i < piezas.length) {
    const t = siguiente()
    if (!t) break
    const { obra } = piezas[i], cabe = t[1] - t[0]; let n = 1
    while (i + n < piezas.length && piezas[i + n].obra.id === obra.id) n++
    if (deFrente(obra, tipo)) {
      if (cabe < CARA) { trozos.shift(); continue }
      const paso = n > 12 ? 2.4 : 3.6, van = Math.min(n, 1 + Math.floor((cabe - CARA) / paso + 1e-6))
      for (let k = 0; k < van; k++) niveles.at(-1)!.push({ pieza: piezas[i + k], de: 'cara', x: t[0] + k * paso, w: CARA, h: ALTO })
      t[0] += CARA + (van - 1) * paso + 1.4; i += van
    } else {
      const w = GRUESO[obra.formato ?? 'blanda']
      if (cabe < w) { trozos.shift(); continue }
      niveles.at(-1)!.push({ pieza: piezas[i], de: 'canto', x: t[0], w, h: obra.formato === 'omnibus' ? 28 : obra.formato === 'dura' ? 27.4 : 24.6 + (obra.titulo.length % 3) * .7 })
      t[0] += w + .06; i++
    }
  }
  while (niveles.length < min) niveles.push([])
  return niveles
}

/** Lo que levanta un mueble del suelo con lo que lleva encima. `max`, como en `coloca`. */
export function altoDe(s: Pick<Sitio, 'tipo' | 'adornos'>, max = 3) {
  const { caja } = TIPOS_SITIO[tipoDe(s.tipo)], a = (s.adornos ?? []).filter(x => ADORNOS[x.que])
  if (caja) return caja.alto
  return 7 + TABLA + Math.max(max, ...(s.adornos ?? []).map(x => x.balda)) * (LIBRE + TABLA) + Math.max(0, ...a.filter(x => !x.balda).map(x => ADORNOS[x.que].h))
}

/** Píxeles por centímetro para que una habitación de `alto` centímetros quepa entera en su hueco y se vea al menos un mueble. */
export const escala = (ancho: number, hueco: number, alto: number) => Math.round(Math.min(7.5, Math.max(2.4, Math.min(ancho / 70, hueco / alto))) * 100) / 100

/** Cómics de pie dentro de una caja, del fondo al frente, con la misma cámara que el dibujo: a 230 cm y a 150 de alto. */
export function enCaja(piezas: Pieza[], tipo: TipoSitio, max = 16) {
  const { fondo } = TIPOS_SITIO[tipo].caja!, n = Math.min(piezas.length, max), paso = Math.min(3.2, (fondo - 4) / Math.max(1, n))
  return Array.from({ length: n }, (_, i) => {
    const k = 230 / (230 + 1.5 + i * paso), h = 24.5
    return { pieza: piezas[Math.floor((i * piezas.length) / n)], x: ((i * 7) % 5 - 2) * .22 * k, y: 150 + (.6 - 150) * k, w: CARA * k, h: h * k }
  }).reverse()
}

/** Los cómics de un sitio, por título y número. */
export const piezasDe = (d: Datos, id: string): Pieza[] =>
  d.obras.flatMap(obra => d.tomos.filter(t => t.obraId === obra.id && t.loTengo && t.sitioId === id).sort((a, b) => a.numero - b.numero).map(tomo => ({ obra, tomo })))

/** Los muebles, por la parte de la casa donde están. */
export function porDonde(sitios: Sitio[]) {
  const m = new Map<string, { donde: string; sitios: Sitio[] }>()
  for (const s of sitios) { const k = s.donde.trim().toLowerCase(), g = m.get(k) ?? { donde: s.donde.trim(), sitios: [] }; g.sitios.push(s); m.set(k, g) }
  return [...m.values()]
}
