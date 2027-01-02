import type { CSSProperties, ReactNode } from 'react'
import { ADORNOS, ANCHO, LADOS, LIBRE, TABLA, TIPOS_SITIO, centroDe, coloca, enCaja, tipoDe, type Cosa, type Pieza } from '../lib/muebles'
import type { Adorno, Sitio } from '../lib/tipos'
import { Icono, Portada } from './base'

const ARTE = import.meta.glob<string>('../arte/*.webp', { eager: true, query: '?url', import: 'default' })
export const arte = (n: string) => ARTE[`../arte/${n}.webp`]
/** Centímetros del mueble a tamaño de pantalla: lo decide `--cm` */
export const cm = (n: number) => `calc(${Math.round(n * 1000) / 1000} * var(--cm))`

type Props = {
  sitio: Pick<Sitio, 'tipo' | 'nombre' | 'adornos' | 'luz' | 'frontal'>; piezas: Pieza[]
  min?: number; max?: number
  /** Al tocar un cómic */
  alTocar?: (p: Pieza) => void
  /** El que está sacado de la balda */
  fuera?: string
  /** Obra que se está buscando: las demás se apagan */
  busca?: string
  /** Enseña los huecos para adornos */
  decora?: (balda: number, lado: Adorno['lado'], hay?: Adorno) => void
}

/** Dibuja cada sitio como es, con los cómics que tiene dentro. Los muebles son los renders de `arte/`. */
export function Mueble(p: Props) { return TIPOS_SITIO[tipoDe(p.sitio.tipo)].caja ? <Caja {...p} /> : <Libreria {...p} /> }

type Toca = Pick<Props, 'alTocar' | 'fuera' | 'busca'>
const clases = ({ obra, tomo }: Pieza, { fuera, busca }: Toca) => (fuera === tomo.id ? ' fuera' : '') + (busca ? (busca === obra.id ? ' esta' : ' otra') : '')
// El lector de pantalla y el teclado usan la lista que hay debajo: aquí habría cientos de paradas
const Toque = ({ p, t, clase, st, children }: { p: Pieza; t: Toca; clase: string; st: CSSProperties; children: ReactNode }) =>
  t.alTocar ? <button type="button" className={clase + clases(p, t)} style={st} tabIndex={-1} title={p.obra.tipo === 'serie' ? `${p.obra.titulo}, ${p.tomo.numero}` : p.obra.titulo} onClick={() => t.alTocar!(p)}>{children}</button> : <span className={clase} style={st}>{children}</span>

function Comic({ c: { pieza, pieza: { obra, tomo }, de, x, w, h }, t }: { c: Cosa; t: Toca }) {
  const st = { left: cm(x), width: cm(w), height: cm(h), '--w': w, '--c': obra.color } as CSSProperties, src = obra.portada && `url("${obra.portada}")`
  return <Toque p={pieza} t={t} clase={de} st={st}>{de === 'cara' ? <Portada obra={obra} numero={tomo.numero} src={tomo.portada} /> : <>
    {w > 1.2 && <i style={{ backgroundImage: src || undefined }} />}<span>{obra.titulo}</span>{obra.tipo === 'serie' && <b>{tomo.numero}</b>}
  </>}</Toque>
}

const Figura = ({ a, x }: { a: Adorno; x: number }) => ADORNOS[a.que] ? <img className={'adorno ' + a.que} src={arte('a-' + a.que)} alt="" draggable={false} style={{ left: cm(x - ADORNOS[a.que].w / 2), width: cm(ADORNOS[a.que].w) }} /> : null

function Libreria({ sitio, piezas, min, max, decora, ...t }: Props) {
  const tipo = tipoDe(sitio.tipo), niveles = coloca(piezas, sitio, { min, max }), en = (b: number) => (sitio.adornos ?? []).filter(a => a.balda === b), arriba = en(0)
  const huecos = (b: number) => decora && LADOS.map(lado => { const hay = en(b).find(a => a.lado === lado); return (
    <button key={lado} className={'poner' + (hay ? ' puesto' : '')} style={{ left: cm(centroDe({ lado, que: hay?.que }, tipo)) }} aria-label={`${b ? `Balda ${b}` : 'Encima'}, ${lado}: ${hay ? ADORNOS[hay.que]?.nombre ?? 'adorno' : 'vacío'}`} onClick={() => decora(b, lado, hay)}><Icono que={hay ? 'lapiz' : 'mas'} /></button>
  ) })
  return (
    <div className={`mueble libreria ${tipo}` + (sitio.luz ? ' conluz' : '')} aria-hidden={decora ? undefined : true} style={{ width: cm(ANCHO) }}>
      {(!!arriba.length || decora) && <div className="encima" style={{ height: cm(Math.max(decora ? 10 : 0, ...arriba.map(a => ADORNOS[a.que]?.h ?? 0))) }}>{arriba.map(a => <Figura key={a.lado + a.que} a={a} x={centroDe(a, tipo)} />)}{huecos(0)}</div>}
      <img className="parte" src={arte(tipo + '-remate')} alt="" draggable={false} style={{ aspectRatio: `${ANCHO} / ${TABLA}` }} />
      {niveles.map((l, i) => (
        <div className="nivel" key={i} style={{ '--i': i, height: cm(LIBRE + TABLA), backgroundImage: `url("${arte(tipo + '-balda')}")` } as CSSProperties}>
          <div className="encaja comics" style={{ bottom: cm(tipo === 'expositor' ? TABLA + 1.9 : TABLA) }}>
            {l.map(c => <Comic key={c.pieza.tomo.id} c={c} t={t} />)}
          </div>
          <div className="encaja" style={{ bottom: cm(TABLA) }}>{en(i + 1).map(a => <Figura key={a.lado + a.que} a={a} x={centroDe(a, tipo)} />)}</div>
          {(sitio.luz || tipo === 'vitrina') && <i className="tira" />}
          <div className="encaja" style={{ bottom: cm(TABLA) }}>{huecos(i + 1)}</div>
        </div>
      ))}
      <img className="parte" src={arte(tipo + '-zocalo')} alt="" draggable={false} style={{ aspectRatio: '60 / 7' }} />
      {tipo === 'vitrina' && <div className="puertas" style={{ inset: `auto 0 ${cm(7)}`, height: cm(niveles.length * (LIBRE + TABLA) + TABLA) }}><i /><i /></div>}
    </div>
  )
}

function Caja({ sitio, piezas, ...t }: Props) {
  const tipo = tipoDe(sitio.tipo), { alto } = TIPOS_SITIO[tipo].caja!, f = sitio.frontal ? piezas.find(p => p.obra.id === sitio.frontal) : undefined
  return (
    <div className={`mueble caja ${tipo}`} aria-hidden="true" style={{ width: cm(30), height: cm(alto) }}>
      <img src={arte(tipo + '-detras')} alt="" draggable={false} style={{ width: cm(38) }} />
      {enCaja(piezas, tipo).map(({ pieza: p, x, y, w, h }, i) => {
        const st = { left: cm(15 + x - w / 2), bottom: cm(y + 3), width: cm(w), height: cm(h), '--i': i } as CSSProperties, dentro = <Portada obra={p.obra} numero={p.tomo.numero} src={p.tomo.portada} />
        return <Toque key={p.tomo.id} p={p} t={t} clase="cara" st={st}>{dentro}</Toque>
      })}
      <img src={arte(tipo + '-delante')} alt="" draggable={false} style={{ width: cm(38) }} />
      {f && <span className="pegada" style={{ left: cm(10), bottom: cm(4), width: cm(10), height: cm(15) }}><Portada obra={f.obra} numero={f.tomo.numero} src={f.obra.portada ?? f.tomo.portada} /></span>}
    </div>
  )
}
