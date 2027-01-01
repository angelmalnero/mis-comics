import { useState, type CSSProperties } from 'react'
import { cargaEjemplo } from '../lib/ejemplo'
import { cuantos, estadoDe, faltan, tengo } from '../lib/faltan'
import { FORMATOS, LISTA_FORMATOS, describe, pasaFiltro } from '../lib/formatos'
import { normaliza } from '../lib/texto'
import type { Datos, Obra } from '../lib/tipos'
import { Icono, Letrero, Libro, useViva } from '../piezas/base'
import { Mascota } from '../piezas/Mascota'

const FILTROS = [['todo', 'Todo'], ['series', 'Series'], ['unicos', 'Tomos únicos'], ['completas', 'Completas']] as const
let yaEntro = false

export function Coleccion({ d }: { d: Datos }) {
  const [f, ponF] = useState<(typeof FILTROS)[number][0]>('todo')
  const [formato, ponFormato] = useState('')
  const ediciones = [...new Set(d.obras.map(o => o.edicion).filter((x): x is string => !!x))].sort(), formatos = LISTA_FORMATOS.filter(x => d.obras.some(o => o.formato === x))
  const [q, ponQ] = useState('')
  const [entra] = useState(() => { const e = !yaEntro; yaEntro = true; return e })
  const pasa = (o: Obra) =>
    (f === 'todo' || (f === 'series' && o.tipo === 'serie') || (f === 'unicos' && o.tipo === 'unico') || (f === 'completas' && o.tipo === 'serie' && o.total !== null && !faltan(o, d.tomos).length)) &&
    pasaFiltro(o, formato) && normaliza(`${o.titulo} ${describe(o)} ${o.autores} ${o.editorial}`).includes(normaliza(q))
  const lista = d.obras.filter(pasa)

  if (!d.obras.length) return <Vacia />
  return (
    <main>
      <Letrero titulo="Colección" />
      <div className="ancho buscador"><label className="buscar"><Icono que="lupa" /><input type="search" aria-label="Buscar en mi colección" placeholder="Título, autor o edición" value={q} onChange={e => ponQ(e.target.value)} /></label></div>
      <div className="ancho filtros">
        {FILTROS.map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => ponF(k)}>{t}</button>)}
        {!!(formatos.length + ediciones.length || formato) && <select aria-label="Formato" className={formato ? 'puesto1' : ''} value={formato} onChange={e => ponFormato(e.target.value)}>
          <option value="">Cualquier formato</option>{formatos.map(x => <option key={x} value={x}>{FORMATOS[x].nombre}</option>)}
          {!!ediciones.length && <optgroup label="Ediciones">{ediciones.map(x => <option key={x} value={'e:' + x}>{x}</option>)}</optgroup>}
          {d.obras.some(o => !o.formato) && <option value="sin">Sin formato apuntado</option>}
        </select>}
      </div>
      <div className={'ancho rejilla' + (entra ? ' entra' : '')}>{lista.map((o, i) => <Puesto key={o.id} o={o} d={d} i={i} />)}</div>
      {!lista.length && <p className="ancho aviso">{q ? 'No tienes ningún cómic con ese nombre.' : formato ? 'No tienes ninguno así.' : 'Aquí todavía no hay nada.'}</p>}
    </main>
  )
}

function Puesto({ o, d, i }: { o: Obra; d: Datos; i: number }) {
  const e = estadoDe(o, d.tomos), viva = useViva('obra:' + o.id), mios = tengo(o, d.tomos).length
  return (
    <a className="puesto" href={`#/obra/${o.id}`} style={{ '--i': Math.min(i, 14) } as CSSProperties}>
      <div className="plibro" style={viva}><Libro obra={o} giro={20} grosor={o.formato ? 18 : 10 + Math.min(18, cuantos(o, d.tomos))} /></div>
      <strong>{o.titulo}</strong>
      {o.tipo === 'serie' && o.total !== null && <i className={'avance' + (mios >= o.total ? ' lleno' : '')} aria-hidden="true"><i style={{ width: `${Math.min(100, (mios / o.total) * 100)}%` }} /></i>}
      <span className={e.pendiente ? 'pendiente' : ''}>{e.texto}</span>{describe(o) && <span>{describe(o)}</span>}
    </a>
  )
}

export function Vacia() {
  const [va, pon] = useState(false)
  return (
    <main className="vacia">
      <div className="enlahabitacion"><Mascota gesto="contento" /></div>
      <div className="ancho">
        <h1>Hola, soy Tomo</h1>
        <p>Apunta tus cómics y dónde los guardas. Yo te digo dónde está cada uno y cuáles te faltan.</p>
        <a className="boton" href="#/anadir">Añadir mi primer cómic</a>
        <a className="borde" href="#/ajustes">Ya la tengo en otro aparato</a>
        <button className="enlace" disabled={va} onClick={async () => { pon(true); try { await cargaEjemplo(); scrollTo(0, 0) } finally { pon(false) } }}>Verla con una colección de ejemplo</button>
      </div>
    </main>
  )
}
