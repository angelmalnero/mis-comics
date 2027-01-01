import { createContext, use, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ponAspecto, useOscuro } from '../lib/aspecto'
import { grosor as mide } from '../lib/formatos'
import { camino, enComun, partes } from '../lib/ruta'
import type { Obra } from '../lib/tipos'

export const ir = (r: string) => { location.hash = '#/' + r }
export const atras = (a = '') => (history.length > 1 ? history.back() : ir(a))
export const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lo que está creciendo de una pantalla a otra: `sitio:id` u `obra:id`. Solo dura lo que la animación. */
export const Viva = createContext<string | undefined>(undefined)
export const useViva = (clave: string, si = true): CSSProperties | undefined => (use(Viva) === clave && si ? { viewTransitionName: 'viva' } : undefined)

export function useRuta() {
  const [r, pon] = useState(() => partes(location.hash)), [viva, ponViva] = useState<string>()
  useEffect(() => {
    const c = camino(location.hash || '#/')
    let de = partes(location.hash)
    const f = () => {
      const a = partes(location.hash), { vuelve, y } = c.va(location.hash || '#/', scrollY), comun = enComun(de, a), cambia = () => { flushSync(() => pon(a)); scrollTo(0, y) }
      de = a
      if (!document.startViewTransition || calma()) return cambia()
      flushSync(() => ponViva(comun))
      document.documentElement.dataset.va = comun ? 'crece' : vuelve ? 'vuelve' : 'sigue'
      const t = document.startViewTransition(cambia), nada = () => {}
      // Si otra la corta a medias no pasa nada: la pantalla ya ha cambiado
      t.ready.catch(nada); t.updateCallbackDone.catch(nada); t.finished.catch(nada).finally(() => ponViva(v => (v === comun ? undefined : v)))
    }
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  return { ruta: r, viva }
}

export function Portada({ obra, src, numero }: { obra: Obra; src?: string; numero?: number }) {
  const s = src ?? (numero === undefined || numero === 1 || obra.tipo === 'unico' ? obra.portada : undefined)
  if (s) return <img className="portada" src={s} alt="" draggable={false} loading="lazy" />
  // Sin portada: una de tinta plana con su título, nunca un icono gris
  return (
    <div className="portada sinfoto" style={{ background: obra.color }}>
      <span style={{ fontSize: `${obra.titulo.length > 22 ? 11 : obra.titulo.length > 12 ? 14 : 18}cqw` }}>{obra.titulo}</span>
      {numero !== undefined && obra.tipo === 'serie' && <b>{numero}</b>}
    </div>
  )
}

export function Libro({ obra, giro = 24, grosor = 16, numero, src }: { obra: Obra; giro?: number; grosor?: number; numero?: number; src?: string }) {
  return (
    <div className="libro" style={{ '--g': `${mide(obra, grosor)}px`, '--giro': `${giro}deg`, '--c': obra.color } as CSSProperties}>
      <div className="cuerpo">
        <i className="atras" /><i className="hojas" /><i className="lomo" />
        <div className="frente"><Portada obra={obra} numero={numero} src={src} /></div>
      </div>
    </div>
  )
}

/** Hoja que sube desde abajo. Se cierra con el botón, tocando fuera o arrastrándola hacia abajo. */
export function Hoja({ titulo, cierra, children }: { titulo: string; cierra: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), dedo = useRef<{ y: number; t: number } | undefined>(undefined), yendose = useRef(false)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  const sal = (desde = 0) => {
    if (yendose.current) return
    yendose.current = true
    if (calma()) return cierra()
    const d = r.current!, grande = matchMedia('(min-width: 900px)').matches
    d.classList.add('sale')
    const a = d.animate([{ transform: `translateY(${desde}px)`, opacity: 1 }, grande ? { transform: 'translateY(16px)', opacity: 0 } : { transform: 'translateY(100%)', opacity: 1 }], { duration: grande ? 140 : 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
    a.onfinish = cierra
  }
  const suelta = (y?: number) => {
    const g = dedo.current; dedo.current = undefined
    if (!g || y === undefined) return
    const baja = Math.max(0, y - g.y), d = r.current!
    d.style.transform = ''
    if (baja > 110 || (baja > 24 && baja / (performance.now() - g.t) > .5)) sal(baja)
    else if (baja && !calma()) d.animate([{ transform: `translateY(${baja}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' })
  }
  return (
    <dialog ref={r} className="hoja" onCancel={e => { e.preventDefault(); sal() }} onClick={e => e.target === r.current && sal()} aria-label={titulo}>
      <div className="hojadentro">
        <header onPointerDown={e => { if ((e.target as Element).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); dedo.current = { y: e.clientY, t: performance.now() } }}
          onPointerMove={e => { if (dedo.current) r.current!.style.transform = `translateY(${Math.max(0, e.clientY - dedo.current.y)}px)` }} onPointerUp={e => suelta(e.clientY)} onPointerCancel={e => suelta(e.clientY)}>
          <h2>{titulo}</h2><button className="plano" onClick={() => sal()}>Cerrar</button></header>
        {children}
      </div>
    </dialog>
  )
}

const DIBUJOS = {
  ajustes: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M19.400 13.500l1.800 1.400-2 3.400-2.100-.8a7 7 0 0 1-2 1.200L14.700 21h-4l-.4-2.300a7 7 0 0 1-2-1.200l-2.200.8-2-3.400 1.800-1.400a7 7 0 0 1 0-3L4.100 9.100l2-3.400 2.200.8a7 7 0 0 1 2-1.200L10.700 3h4l.4 2.300a7 7 0 0 1 2 1.200l2.100-.8 2 3.400-1.800 1.400a7 7 0 0 1 0 3',
  lupa: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16.200 16.200 21 21', codigo: 'M4 6v12M7.500 6v12M10 6v12M13.500 6v12M16 6v12M20 6v12', foto: 'M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 10.200a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600',
  cruz: 'M6 6l12 12M18 6 6 18', sigue: 'M9 5l7 7-7 7', mas: 'M12 5v14M5 12h14', pincel: 'M20 4 11.500 12.500M9.500 12c-2.600 0-4 1.700-4 3.800 0 1.700-.9 2.700-2.500 3.200 4.500 1.700 9.500.4 9.500-3.700 0-2-1.300-3.300-3-3.300', lapiz: 'M5 19h4L19.500 8.500l-4-4L5 15zM13 7l4 4', meter: 'M4 10v10h16V10M12 3v11M8 10l4 4 4-4', luna: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M19.100 4.900l-1.800 1.800M6.700 17.300l-1.800 1.800', bien: 'M5 12.500 10 17.500 19.500 7',
}
export const Icono = ({ que }: { que: keyof typeof DIBUJOS }) => <svg className="icono" viewBox="0 0 24 24" aria-hidden="true"><path d={DIBUJOS[que]} /></svg>

/** Enciende o apaga la luz de la app. */
function Interruptor() {
  const o = useOscuro()
  return <button className="redondo luz" aria-label={o ? 'Poner en claro' : 'Poner en oscuro'} onClick={() => ponAspecto(o ? 'claro' : 'oscuro')}><Icono que={o ? 'sol' : 'luna'} /></button>
}

export const Letrero = ({ titulo, children }: { titulo: string; children?: ReactNode }) => <header className="ancho letrero"><h1>{titulo}</h1>{children}<Interruptor /><a className="redondo" href="#/ajustes" aria-label="Ajustes"><Icono que="ajustes" /></a></header>

export function Cabeza({ titulo, vuelve, children, color, accion }: { titulo: string; vuelve?: string; accion?: ReactNode; children?: ReactNode; color?: string }) {
  return (
    <header className="cabeza" style={color ? { background: color } : undefined}>
      <div className="ancho">
        <div className="fila">
          {vuelve !== undefined && <button className="volver" aria-label="Volver" onClick={() => atras(vuelve)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
          <h1>{titulo}</h1>{accion}
        </div>
        {children}
      </div>
    </header>
  )
}
