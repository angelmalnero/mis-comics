import { useEffect, useRef, useState } from 'react'
import { db } from '../lib/db'
import { amplia, gesto, inicial, tecla, type Hueco } from '../lib/encuadre'
import type { Encuadre, Obra, Tomo } from '../lib/tipos'
import { Lomos } from './Lomos'

/** Mover y ampliar el dibujo sobre los propios lomos, con dedo, ratón o teclado. */
export function Encuadrar({ obra, total, tomos, cierra }: { obra: Obra; total: number; tomos: Map<number, Tomo>; cierra: () => void }) {
  const caja = useRef<HTMLDivElement>(null), dedos = useRef(new Map<number, { x: number; y: number }>())
  const [e, pon] = useState<Encuadre | undefined>(obra.encuadre), [forma, ponForma] = useState(0)
  const src = obra.panorama ?? obra.portada!

  useEffect(() => { const i = new Image(); i.onload = () => ponForma(i.naturalHeight / i.naturalWidth); i.src = src }, [src])
  useEffect(() => { caja.current?.focus({ preventScroll: true }) }, [])

  // El hueco son las filas de lomos juntas, sin las baldas que las separan
  const hueco = (): Hueco => { const l = [...caja.current!.querySelectorAll<HTMLElement>('.filalomos')]; return { ancho: l[0].clientWidth, alto: l.length * l[0].querySelector<HTMLElement>('.plaza')!.offsetHeight } }
  const cambia = (f: (e: Encuadre, h: Hueco) => Encuadre | undefined) => { if (!forma) return; const h = hueco(); pon(v => f(v ?? inicial(forma, h, !!obra.panorama), h) ?? v) }
  const punto = (x: { clientX: number; clientY: number }) => { const r = caja.current!.getBoundingClientRect(); return { x: x.clientX - r.left, y: x.clientY - r.top } }

  const rueda = useRef<(x: WheelEvent) => void>(() => {})
  rueda.current = x => { x.preventDefault(); const p = punto(x), f = Math.exp(-Math.max(-60, Math.min(60, x.deltaY)) * 0.004); cambia((v, h) => amplia(v, f, h, p)) }
  // React pone la rueda como pasiva y entonces no se puede parar el desplazamiento de la página
  useEffect(() => { const c = caja.current!, f = (x: WheelEvent) => rueda.current(x); c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f) }, [])

  const suelta = (x: React.PointerEvent) => { dedos.current.delete(x.pointerId) }
  const guarda = async () => { await db.obras.update(obra.id, { encuadre: e, lomos: 'dibujo' }); cierra() }
  return <>
    <div className="ancho sinbalda">
      <div ref={caja} className="encuadrar" tabIndex={0} role="group" aria-label="Dibujo de los lomos. Flechas para moverlo, más y menos para ampliarlo."
        onPointerDown={x => { if (x.button || dedos.current.size > 1) return; x.currentTarget.setPointerCapture(x.pointerId); dedos.current.set(x.pointerId, punto(x)) }}
        onPointerMove={x => {
          if (!dedos.current.has(x.pointerId)) return
          const antes = [...dedos.current.values()]
          dedos.current.set(x.pointerId, punto(x))
          const ahora = [...dedos.current.values()]
          cambia((v, h) => gesto(v, antes, ahora, h))
        }}
        onPointerUp={suelta} onPointerCancel={suelta}
        onKeyDown={x => {
          if (x.key === 'Escape') return cierra()
          if (x.ctrlKey || x.metaKey || x.altKey || !/^(Arrow.*|[-+=])$/.test(x.key)) return
          x.preventDefault(); cambia((v, h) => tecla(v, x.key, h))
        }}>
        <Lomos obra={{ ...obra, encuadre: e }} total={total} tomos={tomos} entero />
      </div>
    </div>
    <div className="ancho encuadre">
      <p>Arrastra para mover el dibujo. Con dos dedos, la rueda o los botones lo amplías. Los tomos que te faltan se ven más oscuros.</p>
      <div className="botones"><button className="borde" onClick={() => cambia((v, h) => amplia(v, 1.25, h))}>Ampliar</button><button className="borde" onClick={() => cambia((v, h) => amplia(v, 0.8, h))}>Alejar</button><button className="enlace" disabled={!e} onClick={() => pon(undefined)}>Como al principio</button></div>
      <div className="botones"><button className="boton" onClick={guarda}>Guardar encuadre</button><button className="plano" onClick={cierra}>Cancelar</button></div>
    </div>
  </>
}
