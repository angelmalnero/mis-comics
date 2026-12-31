import type { Obra, Tomo } from '../lib/tipos'
import { Portada } from './base'

type P = { obra: Obra; numeros: number[]; tomos: Map<number, Tomo>; foco?: number; siguiente?: number; alTocar?: (n: number) => void; nuevo?: number }

/** Cada número de la serie, de frente y con su propia portada. */
export function Frentes({ obra, numeros, tomos, foco, siguiente, alTocar, nuevo }: P) {
  return (
    <ul className="frentes">
      {numeros.map(n => {
        const t = tomos.get(n), si = !!t?.loTengo
        const dentro = si ? <span className={'de' + (nuevo === n ? ' cae' : '')}><Portada obra={obra} numero={n} src={t?.portada} /></span> : <b className="sitiolibre">{n}</b>
        return (
          <li key={n}>
            {alTocar
              ? <button className={foco === n ? 'foco' : ''} aria-label={`Tomo ${n}, ${si ? 'lo tienes' : n === siguiente ? 'el siguiente' : 'te falta'}`} onClick={() => alTocar(n)}>{dentro}</button>
              : dentro}
            <i className="balda" aria-hidden="true" />
          </li>
        )
      })}
    </ul>
  )
}
