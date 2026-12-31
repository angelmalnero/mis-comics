import { animate, useMotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { grosor } from '../lib/formatos'
import type { Obra, Tomo } from '../lib/tipos'
import { Portada } from './base'

type P = { obra: Obra; total: number; tomos: Map<number, Tomo>; foco: number; siguiente?: number; alFoco: (n: number) => void; nuevo?: number }
const VENTANA = 6

/** Carrusel 3D de tomos. Mientras se arrastra se mueven las capas a mano, sin pasar por React. */
export function Carrusel({ obra, total, tomos, foco, siguiente, alFoco, nuevo }: P) {
  const caja = useRef<HTMLDivElement>(null)
  const pos = useMotionValue(foco - 1)
  const capas = useRef(new Map<number, HTMLElement>())
  const [centro, ponCentro] = useState(foco - 1)
  const gesto = useRef({ x: 0, p: 0, ux: 0, ut: 0, v: 0, activo: false, movido: false })
  const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  const pinta = () => {
    const w = caja.current?.clientWidth ?? 390, libro = Math.min(284, w * 0.55), a = Math.min(libro * 0.92, w * 0.4), b = libro * 0.38, p = pos.get()
    capas.current.forEach((el, i) => {
      const d = i - p, e = Math.abs(d), c = Math.max(-1, Math.min(1, d))
      el.style.width = `${libro}px`
      el.style.transform = `translate(-50%,0) translate3d(${c * a + Math.sign(d) * Math.max(0, e - 1) * b}px,0,${-Math.min(e, 1) * 120 - Math.max(0, e - 1) * 34}px) rotateY(${-c * 54}deg)`
      el.style.zIndex = String(60 - Math.round(e * 2))
      el.style.setProperty('--sombra', String(Math.min(0.55, e * 0.22)))
    })
  }
  useLayoutEffect(pinta)
  useEffect(() => {
    const quita = pos.on('change', p => { pinta(); const c = Math.round(p); ponCentro(v => (v === c ? v : c)) })
    const o = new ResizeObserver(pinta); o.observe(caja.current!)
    return () => { quita(); o.disconnect() }
  }, [])

  const va = (i: number, v = 0) => {
    const d = Math.max(0, Math.min(total - 1, i))
    if (calma()) pos.set(d)
    else animate(pos, d, { type: 'spring', stiffness: 210, damping: 26, velocity: v })
  }
  useEffect(() => { if (!gesto.current.activo && Math.abs(pos.get() - (foco - 1)) > 0.01) va(foco - 1) }, [foco, total])

  const suelta = () => {
    const g = gesto.current
    if (!g.activo) return
    g.activo = false
    if (!g.movido) return
    const paso = Math.min(284, caja.current!.clientWidth * 0.55) * 0.62
    const quieto = performance.now() - g.ut > 90 ? 0 : g.v
    const d = Math.max(0, Math.min(total - 1, Math.round(pos.get() - (quieto * 170) / paso)))
    va(d, (-quieto * 1000) / paso)
    alFoco(d + 1)
    setTimeout(() => { g.movido = false }, 50)
  }

  const desde = Math.max(0, centro - VENTANA), hasta = Math.min(total - 1, centro + VENTANA)
  return (
    <div ref={caja} className="carrusel" role="group" aria-label="Tomos, arrastra hacia los lados"
      onPointerDown={e => { if (e.button) return; pos.stop(); gesto.current = { x: e.clientX, p: pos.get(), ux: e.clientX, ut: performance.now(), v: 0, activo: true, movido: false } }}
      onPointerMove={e => {
        const g = gesto.current
        if (!g.activo) return
        const dx = e.clientX - g.x
        if (!g.movido) { if (Math.abs(dx) < 7) return; g.movido = true; e.currentTarget.setPointerCapture(e.pointerId) }
        const t = performance.now(), dt = t - g.ut
        if (dt > 0) g.v = 0.6 * ((e.clientX - g.ux) / dt) + 0.4 * g.v
        g.ux = e.clientX; g.ut = t
        const crudo = g.p - dx / (Math.min(284, e.currentTarget.clientWidth * 0.55) * 0.62)
        pos.set(crudo < 0 ? crudo * 0.3 : crudo > total - 1 ? total - 1 + (crudo - total + 1) * 0.3 : crudo)
      }}
      onPointerUp={suelta} onPointerCancel={suelta}
      onClickCapture={e => { if (gesto.current.movido) { e.stopPropagation(); e.preventDefault() } }}
      onKeyDown={e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); alFoco(Math.max(1, Math.min(total, foco + k))) } }}>
      {Array.from({ length: hasta - desde + 1 }, (_, k) => desde + k).map(i => {
        const n = i + 1, t = tomos.get(n), si = !!t?.loTengo
        return (
          <button key={i} ref={el => { if (el) capas.current.set(i, el); else capas.current.delete(i) }} className="tomo3d" tabIndex={n === foco ? 0 : -1}
            aria-label={`${obra.tipo === 'unico' ? obra.titulo : `Tomo ${n}`}, ${si ? 'lo tienes' : n === siguiente ? 'el siguiente' : 'te falta'}`} onClick={() => alFoco(n)} style={{ '--c': obra.color, '--g': `${grosor(obra, 24)}px` } as React.CSSProperties}>
            {si ? (
              <span className={'cuerpo' + (nuevo === n ? ' cae' : '')}><i className="hojas" /><i className="lomo" /><span className="frente"><Portada obra={obra} numero={n} src={t?.portada} /><i className="velo" /></span></span>
            ) : (
              <span className="hueco"><b>{n}</b>{n === siguiente ? 'El siguiente' : 'Te falta'}</span>
            )}
          </button>
        )
      })}
      {total > 1 && <>
        <button className="flecha izq" aria-label="Tomo anterior" disabled={foco <= 1} onClick={() => alFoco(foco - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <button className="flecha der" aria-label="Tomo siguiente" disabled={foco >= total} onClick={() => alFoco(foco + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
      </>}
    </div>
  )
}
