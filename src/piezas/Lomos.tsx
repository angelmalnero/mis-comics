import type { CSSProperties } from 'react'
import { estilo } from '../lib/encuadre'
import type { Obra, Tomo } from '../lib/tipos'

/** Los lomos de la serie forman entre todos un dibujo. Cada tomo que consigues rellena su trozo. */
export function Lomos({ obra, total, tomos, foco, alTocar, entra, nuevo, entero }: { obra: Obra; total: number; tomos: Map<number, Tomo>; foco?: number; alTocar?: (n: number) => void; entra?: boolean; nuevo?: number; /** Enseña también, más oscuros, los trozos que faltan */ entero?: boolean }) {
  const porFila = total <= 24 ? Math.max(total, 6) : 18, filas = Math.ceil(total / porFila)
  const img = obra.panorama ?? obra.portada, fondo = img && `url("${img}")`
  return (
    <div className="lomos" style={{ '--n': porFila } as CSSProperties}>
      {Array.from({ length: filas }, (_, f) => (
        <div className="filalomos" key={f}>
          <div className="lomosdentro">
            {Array.from({ length: Math.min(porFila, total - f * porFila) }, (_, k) => {
              const n = f * porFila + k + 1, si = !!tomos.get(n)?.loTengo
              const st: CSSProperties = {
                // Sin `background` a secas: al quitarlo, el navegador borra también tamaño y posición
                backgroundImage: fondo || undefined, backgroundColor: obra.color,
                backgroundSize: obra.panorama ? `${porFila * 100}% ${filas * 100}%` : `${porFila * 100}% auto`,
                backgroundPosition: `${porFila > 1 ? (k / (porFila - 1)) * 100 : 0}% ${obra.panorama ? (filas > 1 ? (f / (filas - 1)) * 100 : 0) + '%' : `calc(-38cqw - ${f} * var(--alto))`}`,
                ...(img && obra.encuadre ? estilo(obra.encuadre, { porFila, filas, k, f }) : {}),
                animationDelay: entra ? `${120 + n * 35}ms` : undefined,
              }
              const dentro = (si || entero) && <i className={'lomito' + (si ? '' : ' falta') + (entra ? ' entra' : nuevo === n ? ' entra' : '')} style={st} />
              return alTocar
                ? <button key={n} className={'plaza' + (foco === n ? ' foco' : '')} aria-label={`Tomo ${n}, ${si ? 'lo tienes' : 'te falta'}`} onClick={() => alTocar(n)}>{dentro}</button>
                : <span key={n} className="plaza">{dentro}</span>
            })}
          </div>
          <div className="balda" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}
