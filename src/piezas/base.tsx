import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { grosor as mide } from '../lib/formatos'
import type { Obra } from '../lib/tipos'

export const ir = (r: string) => { location.hash = '#/' + r }
export const atras = (a = '') => (history.length > 1 ? history.back() : ir(a))
export function useRuta() {
  const lee = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  const [r, pon] = useState(lee)
  useEffect(() => { const f = () => { pon(lee()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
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

export function Hoja({ titulo, cierra, children }: { titulo: string; cierra: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={r} className="hoja" onCancel={e => { e.preventDefault(); cierra() }} onClick={e => e.target === r.current && cierra()} aria-label={titulo}>
      <div className="hojadentro">
        <header><h2>{titulo}</h2><button className="plano" onClick={cierra}>Cerrar</button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Cabeza({ titulo, vuelve, children, color }: { titulo: string; vuelve?: string; children?: ReactNode; color?: string }) {
  return (
    <header className="cabeza" style={color ? { background: color } : undefined}>
      <div className="ancho">
        <div className="fila">
          {vuelve !== undefined && <button className="volver" aria-label="Volver" onClick={() => atras(vuelve)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
          <h1>{titulo}</h1>
        </div>
        {children}
      </div>
      <div className="balda" aria-hidden="true" />
    </header>
  )
}
