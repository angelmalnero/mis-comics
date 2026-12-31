import type { Encuadre, Obra } from './tipos'

/**
 * El encuadre es qué parte de la imagen se ve en los lomos. No depende del tamaño de la pantalla:
 * `x` e `y` son el punto de la imagen (de 0 a 1) que queda en el centro, y `zoom` 1 es la imagen
 * lo más pequeña posible sin dejar huecos. Así el móvil y el ordenador centran lo mismo.
 * Una obra sin encuadre se pinta como siempre.
 */
export type Hueco = { ancho: number; alto: number }
type Punto = { x: number; y: number }
export const ZOOM = 6
const entre = (a: number, v: number, b: number) => Math.min(b, Math.max(a, v))

/** Lo que mide la imagen entera, en píxeles, con ese encuadre. */
const medida = (e: Encuadre, h: Hueco) => { const ancho = e.zoom * Math.max(h.ancho, h.alto / e.forma); return { ancho, alto: ancho * e.forma } }

/** Ni más pequeña que el hueco ni con los bordes por dentro. */
export function limita(e: Encuadre, h: Hueco): Encuadre {
  const zoom = entre(1, e.zoom, ZOOM), m = medida({ ...e, zoom }, h), mx = Math.min(0.5, h.ancho / m.ancho / 2), my = Math.min(0.5, h.alto / m.alto / 2)
  return { zoom, x: entre(mx, e.x, 1 - mx), y: entre(my, e.y, 1 - my), forma: e.forma }
}

/** El encuadre que más se parece a lo que se ve en una obra que aún no tiene. */
export function inicial(forma: number, h: Hueco, panorama: boolean): Encuadre {
  const e = { x: 0.5, y: 0.5, zoom: 1, forma }
  return limita(panorama ? e : { ...e, y: (0.38 * h.ancho + h.alto / 2) / medida(e, h).alto }, h)
}

/** Arrastrar: la imagen sigue al dedo. */
export const mueve = (e: Encuadre, dx: number, dy: number, h: Hueco) => { const m = medida(e, h); return limita({ ...e, x: e.x - dx / m.ancho, y: e.y - dy / m.alto }, h) }

/** Ampliar dejando quieto el punto `p`, medido desde la esquina del hueco. */
export function amplia(e: Encuadre, factor: number, h: Hueco, p: Punto = { x: h.ancho / 2, y: h.alto / 2 }): Encuadre {
  const zoom = entre(1, e.zoom * factor, ZOOM), a = medida(e, h), b = medida({ ...e, zoom }, h), dx = p.x - h.ancho / 2, dy = p.y - h.alto / 2
  return limita({ ...e, zoom, x: e.x + dx / a.ancho - dx / b.ancho, y: e.y + dy / a.alto - dy / b.alto }, h)
}

/** Uno o dos dedos que pasan de un sitio a otro. */
export function gesto(e: Encuadre, antes: Punto[], ahora: Punto[], h: Hueco): Encuadre {
  const medio = (l: Punto[]) => ({ x: l.reduce((s, p) => s + p.x, 0) / l.length, y: l.reduce((s, p) => s + p.y, 0) / l.length })
  const lejos = (l: Punto[]) => Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), a = medio(antes), b = medio(ahora)
  const movido = mueve(e, b.x - a.x, b.y - a.y, h)
  return antes.length > 1 && ahora.length > 1 && lejos(antes) > 0 ? amplia(movido, lejos(ahora) / lejos(antes), h, b) : movido
}

/** Flechas para mover, más y menos para ampliar. undefined si la tecla no es de aquí. */
export function tecla(e: Encuadre, k: string, h: Hueco): Encuadre | undefined {
  const paso = h.ancho * 0.03
  if (k === 'ArrowLeft') return mueve(e, paso, 0, h)
  if (k === 'ArrowRight') return mueve(e, -paso, 0, h)
  if (k === 'ArrowUp') return mueve(e, 0, paso, h)
  if (k === 'ArrowDown') return mueve(e, 0, -paso, h)
  if (k === '+' || k === '=') return amplia(e, 1.15, h)
  if (k === '-') return amplia(e, 1 / 1.15, h)
}

/** Lo mismo que `limita`, dicho en CSS, para que se ajuste solo al ancho de cada pantalla. */
export function estilo(e: Encuadre, { porFila, filas, k, f }: { porFila: number; filas: number; k: number; f: number }) {
  const W = '100cqw', H = `${filas} * var(--alto)`, ancho = `${e.zoom} * max(${W}, ${H} / ${e.forma})`, alto = `${ancho} * ${e.forma}`
  return {
    backgroundSize: `calc(${ancho}) calc(${alto})`,
    backgroundPosition: `calc(min(0px, max(${W} - ${ancho}, ${W} / 2 - ${e.x} * ${ancho})) - ${k} * ${W} / ${porFila}) calc(min(0px, max(${H} - ${alto}, ${H} / 2 - ${e.y} * ${alto})) - ${f} * var(--alto))`,
  }
}

/** Con otra imagen el encuadre ya no vale, salvo que los lomos usen el panorama, que no cambia. */
export const trasPortada = (obra: Obra, portada?: string) => (portada === obra.portada || obra.panorama ? obra.encuadre : undefined)
