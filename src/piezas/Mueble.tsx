import type { CSSProperties } from 'react'
import type { Obra, Sitio, Tomo } from '../lib/tipos'
import { Portada } from './base'

export type Pieza = { obra: Obra; tomo: Tomo }

/** Dibuja cada sitio según lo que es, con los cómics que tiene dentro. */
export function Mueble({ sitio, piezas, grande }: { sitio: Pick<Sitio, 'tipo' | 'nombre'>; piezas: Pieza[]; grande?: boolean }) {
  const caja = sitio.tipo === 'carton' || sitio.tipo === 'larga'
  if (caja) {
    const max = sitio.tipo === 'larga' ? 9 : 5
    // Un cómic de cada título primero, para que se vea la variedad
    const vistos = new Set<string>(), uno = piezas.filter(p => !vistos.has(p.obra.id) && vistos.add(p.obra.id)), fila = [...uno, ...piezas.filter(p => !uno.includes(p))].slice(0, max)
    return (
      <div className={`mueble ${sitio.tipo}` + (grande ? ' grande' : '')} aria-hidden="true">
        <div className="asoman">{fila.map((p, i) => <span key={p.tomo.id} style={{ '--i': i, '--m': fila.length, '--r': `${((i * 37) % 9) - 4}deg` } as CSSProperties}><Portada obra={p.obra} numero={p.tomo.numero} src={p.tomo.portada} /></span>)}</div>
        <i className="solapa s1" /><i className="solapa s2" />
        <div className="carton"><i className="cinta" /><i className="asa" /><b>{sitio.nombre}</b></div>
      </div>
    )
  }
  const baldas = grande ? 3 : 2, caben = sitio.tipo === 'vitrina' ? 3 : grande ? 22 : 15
  const lista = sitio.tipo === 'vitrina' ? piezas.filter((p, i) => piezas.findIndex(q => q.obra.id === p.obra.id) === i) : piezas
  return (
    <div className={`mueble estante ${sitio.tipo}` + (grande ? ' grande' : '')} aria-hidden="true">
      {Array.from({ length: baldas }, (_, b) => (
        <div className="nivel" key={b}>
          {lista.slice(b * caben, (b + 1) * caben).map((p, i) => sitio.tipo === 'vitrina'
            ? <span className="cara" key={p.tomo.id}><Portada obra={p.obra} numero={p.tomo.numero} src={p.tomo.portada} /></span>
            : <i key={p.tomo.id} style={{ background: p.obra.color, height: `${76 + ((p.obra.titulo.length * 7) % 20)}%`, '--w': caben } as CSSProperties} className={i % 2 ? 'par' : ''} />)}
        </div>
      ))}
      {sitio.tipo === 'vitrina' && <i className="puertas" />}
    </div>
  )
}
