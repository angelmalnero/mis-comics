import type { Datos, Rincon, Sala, Sitio } from './tipos'

/** Todo en centímetros, igual que los dibujos de `arte/sala.py`. Las claves se guardan: no cambiarlas. Una que no se conoce no se pinta. */
export const COSAS: Record<string, { nombre: string; en: 'pared' | 'suelo'; w: number; h: number; /** alumbra de noche */ luz?: string }> = {
  cuadro: { nombre: 'Cuadro con tu cómic', en: 'pared', w: 40, h: 49 }, ventana: { nombre: 'Ventana', en: 'pared', w: 76, h: 75 }, reloj: { nombre: 'Reloj en hora', en: 'pared', w: 34, h: 32 },
  neon: { nombre: 'Neón', en: 'pared', w: 50, h: 38, luz: '#ff5f86' }, pum: { nombre: 'Cartel ¡PUM!', en: 'pared', w: 58, h: 38 },
  pie: { nombre: 'Lámpara de pie', en: 'suelo', w: 40, h: 106, luz: '#ffbf73' }, butaca: { nombre: 'Butaca', en: 'suelo', w: 80, h: 86 }, recreativa: { nombre: 'Máquina recreativa', en: 'suelo', w: 68, h: 111, luz: '#7f9bff' },
  ficus: { nombre: 'Planta grande', en: 'suelo', w: 88, h: 100 }, gigante: { nombre: 'Héroe gigante', en: 'suelo', w: 74, h: 86.3 }, gato: { nombre: 'Gato dormido', en: 'suelo', w: 50, h: 27 },
  mesa: { nombre: 'Mesita con cómics', en: 'suelo', w: 56, h: 56 }, puf: { nombre: 'Puf', en: 'suelo', w: 60, h: 35 },
}
export const PAPELES: Record<string, string> = { lisa: 'Lisa', rayas: 'Rayas', puntos: 'Puntos de tebeo', zigzag: 'Zigzag', listones: 'Listones', ladrillo: 'Ladrillo' }
export const SUELOS: Record<string, string> = { roble: 'Roble', claro: 'Madera clara', nogal: 'Nogal', ajedrez: 'Ajedrez', terrazo: 'Terrazo', moqueta: 'Moqueta' }
export const ALFOMBRAS: Record<string, string> = { persa: 'Persa', rayas: 'De rayas', vinetas: 'De tebeo' }
export const TECHOS: Record<string, { nombre: string; h: number; luz?: string }> = { guirnalda: { nombre: 'Bombillas', h: 15, luz: '#ffbf73' }, banderines: { nombre: 'Banderines', h: 19 }, focos: { nombre: 'Focos', h: 16, luz: '#ffd9a0' } }

/** La API no admite más de 200 letras. */
export const claveSala = (donde: string, ejemplo = false) => (ejemplo ? 'ej:' : 'sala:') + donde.trim().toLowerCase().slice(0, 150)
export const salaDe = (d: Pick<Datos, 'salas'>, donde: string): Sala | undefined => d.salas?.find(s => s.id === claveSala(donde)) ?? d.salas?.find(s => s.id === claveSala(donde, true))

/** Los muebles en el orden elegido. Los nuevos van al final. */
export function ordena<T extends Pick<Sitio, 'id'>>(sitios: T[], orden: string[] = []): T[] {
  const p = (s: T) => { const i = orden.indexOf(s.id); return i < 0 ? orden.length : i }
  return [...sitios].sort((a, b) => p(a) - p(b))
}
/** Cambia un mueble por su vecino. */
export function mueve(ids: string[], id: string, paso: -1 | 1): string[] {
  const i = ids.indexOf(id), j = i + paso, l = [...ids]
  if (i < 0 || j < 0 || j >= l.length) return l
  ;[l[i], l[j]] = [l[j], l[i]]
  return l
}

/** Un hueco a cada lado de cada mueble. Lo de un mueble que ya no está pasa al último hueco libre, para que no se pierda. */
export function huecos(sitios: Pick<Sitio, 'id'>[], rincones: Rincon[] = []): Rincon[] {
  const l: Rincon[] = ['', ...sitios.map(s => s.id)].map(tras => ({ tras })), sueltos: Rincon[] = []
  for (const r of rincones) { const i = l.findIndex(x => x.tras === r.tras); if (i >= 0 && vacio(l[i])) l[i] = { ...r }; else sueltos.push(r) }
  for (const r of sueltos) { const i = l.findLastIndex(vacio); if (i >= 0) l[i] = { ...r, tras: l[i].tras } }
  return l
}
export const vacio = (r: Rincon) => !r.pared && !r.suelo

/** Pone una cosa en un hueco, o la quita si no se dice cuál. Devuelve solo los huecos con algo, que es lo que se guarda. */
export const conCosa = (l: Rincon[], tras: string, en: 'pared' | 'suelo', que?: string, obra?: string): Rincon[] =>
  l.map(r => (r.tras !== tras ? r : { ...r, [en]: que, ...(en === 'pared' ? { obra: que === 'cuadro' ? obra : undefined } : {}) })).filter(r => !vacio(r))

const TOPE = 114, OJOS = 58, DINTEL = 105
/** Cuánto ocupa un hueco y a qué altura cuelga lo de la pared: encima de lo del suelo si cabe; si no, al lado. */
export function reparte(r: Rincon) {
  const p = COSAS[r.pared ?? ''], s = COSAS[r.suelo ?? '']
  if (!p && !s) return undefined
  const alto = p ? Math.min(OJOS, DINTEL - p.h) : 0
  if (!p || !s) return { w: (p ?? s).w, pared: p && { x: 0, y: alto }, suelo: s && { x: 0 } }
  const y = Math.max(alto, s.h + 3)
  if (y + p.h > TOPE) return { w: p.w + s.w, pared: { x: 0, y: alto }, suelo: { x: p.w } }
  const w = Math.max(p.w, s.w)
  return { w, pared: { x: (w - p.w) / 2, y }, suelo: { x: (w - s.w) / 2 } }
}
