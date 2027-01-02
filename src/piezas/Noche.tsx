import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useOscuro } from '../lib/aspecto'

/** Lo que da luz y cómo la da. El dibujo de cada una está en `src/estilo.css` (`.haz`) */
const LUCES = ['.techo.alumbra', '.ventana', '.pie', '.neon', '.recreativa', '.tira', '.lampara', '.esta', '.fuera'] as const
type Foco = { de: string; x: number; y: number; w: number; h: number }

/**
 * La noche es un mapa de luz: una capa de penumbra que multiplica todo lo que hay debajo, con un claro donde
 * alumbra cada lámpara. Así lo alumbrado conserva su color y lo demás se apaga, como en un cuarto de verdad.
 * Se pone la última dentro de algo con `position: relative` e `isolation: isolate`.
 */
export function Noche() {
  const oscuro = useOscuro(), r = useRef<HTMLDivElement>(null), [focos, pon] = useState<Foco[]>([])
  useLayoutEffect(() => {
    if (!oscuro) return
    const caja = r.current!.parentElement!
    const mide = () => {
      // Con `offset*`, que no nota las animaciones: así la luz sale en su sitio aunque el mueble aún esté entrando
      const l = LUCES.flatMap(s => [...caja.querySelectorAll<HTMLElement>(s)].filter(e => e.offsetParent).map((e): Foco => {
        let x = 0, y = 0
        for (let p: HTMLElement | null = e; p && p !== caja; p = p.offsetParent as HTMLElement | null) { x += p.offsetLeft; y += p.offsetTop }
        return { de: s === '.techo.alumbra' ? (e.dataset.que ?? 'techo') : s.slice(1), x, y, w: e.offsetWidth, h: e.offsetHeight }
      }))
      pon(v => (JSON.stringify(v) === JSON.stringify(l) ? v : l))
    }
    mide()
    const o = new ResizeObserver(mide); o.observe(caja); return () => o.disconnect()
  })
  if (!oscuro) return null
  return <div className="noche" ref={r} aria-hidden="true">{focos.map((f, i) => <i key={f.de + i} className={'haz de-' + f.de} style={{ left: f.x, top: f.y, width: f.w, height: f.h, '--i': i } as CSSProperties} />)}</div>
}
