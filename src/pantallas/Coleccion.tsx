import { useMemo, useState } from 'react'
import { cargaEjemplo } from '../lib/ejemplo'
import { cuantos, estadoDe, faltan, trozo, vistaLomos } from '../lib/faltan'
import { FORMATOS, LISTA_FORMATOS, describe, pasaFiltro } from '../lib/formatos'
import { normaliza, rangos } from '../lib/texto'
import type { Datos, Obra } from '../lib/tipos'
import { Libro } from '../piezas/base'
import { Frentes } from '../piezas/Frentes'
import { Lomos } from '../piezas/Lomos'
import { Mascota } from '../piezas/Mascota'

const FILTROS = [['todo', 'Todo'], ['series', 'Series'], ['unicos', 'Tomos únicos'], ['completas', 'Completas']] as const
let yaEntro = false

export function Coleccion({ d }: { d: Datos }) {
  const [f, ponF] = useState<(typeof FILTROS)[number][0]>('todo')
  const [formato, ponFormato] = useState('')
  const ediciones = [...new Set(d.obras.map(o => o.edicion).filter((x): x is string => !!x))].sort(), formatos = LISTA_FORMATOS.filter(x => d.obras.some(o => o.formato === x))
  const [q, ponQ] = useState('')
  const [entra] = useState(() => { const e = !yaEntro; yaEntro = true; return e })
  const destacada = useMemo(() => d.obras.find(o => o.tipo === 'serie' && faltan(o, d.tomos).length), [d])
  const pasa = (o: Obra) =>
    (f === 'todo' || (f === 'series' && o.tipo === 'serie') || (f === 'unicos' && o.tipo === 'unico') || (f === 'completas' && o.tipo === 'serie' && o.total !== null && !faltan(o, d.tomos).length)) &&
    pasaFiltro(o, formato) && normaliza(`${o.titulo} ${describe(o)} ${o.autores} ${o.editorial}`).includes(normaliza(q))
  const lista = d.obras.filter(pasa)

  if (!d.obras.length) return <Vacia />
  return (
    <main>
      <header className="cabeza">
        <div className="ancho">
          <div className="fila"><h1>Mis cómics</h1><a className="ajustes" href="#/ajustes">Ajustes</a></div>
          {destacada && (() => {
            const t = new Map(d.tomos.filter(x => x.obraId === destacada.id).map(x => [x.numero, x])), fal = faltan(destacada, d.tomos)
            return (
              <a className="destacada" href={`#/obra/${destacada.id}`}>
                <div className="dlibro"><Libro obra={destacada} giro={28} grosor={22} /></div>
                <div className="dtexto"><h2>{destacada.titulo}</h2><p>{estadoDe(destacada, d.tomos).texto.split(',')[0]}.<br />Te {fal.length === 1 ? 'falta el' : 'faltan'} {rangos(fal)}.</p></div>
                <div className="dlomos">{vistaLomos(destacada) === 'dibujo' ? <Lomos obra={destacada} total={cuantos(destacada, d.tomos)} tomos={t} entra={entra} /> : <Frentes obra={destacada} numeros={trozo(cuantos(destacada, d.tomos), fal[0])} tomos={t} />}</div>
              </a>
            )
          })()}
        </div>
        <div className="balda" aria-hidden="true" />
      </header>
      <div className="ancho">
        <div className="filtros">
          {FILTROS.map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => ponF(k)}>{t}</button>)}
          {!!(formatos.length + ediciones.length || formato) && <select aria-label="Formato" value={formato} onChange={e => ponFormato(e.target.value)}>
            <option value="">Cualquier formato</option>{formatos.map(x => <option key={x} value={x}>{FORMATOS[x].nombre}</option>)}
            {!!ediciones.length && <optgroup label="Ediciones">{ediciones.map(x => <option key={x} value={'e:' + x}>{x}</option>)}</optgroup>}
            {d.obras.some(o => !o.formato) && <option value="sin">Sin formato apuntado</option>}
          </select>}
          <input type="search" aria-label="Buscar en mi colección" placeholder="Buscar" value={q} onChange={e => ponQ(e.target.value)} />
        </div>
      </div>
      <div className="recorte"><div className="ancho rejilla">
        {lista.map(o => {
          const e = estadoDe(o, d.tomos)
          return (
            <a key={o.id} className="puesto" href={`#/obra/${o.id}`}>
              <div className="plibro"><Libro obra={o} grosor={o.formato ? 18 : 10 + Math.min(18, cuantos(o, d.tomos))} /></div>
              <div className="balda" aria-hidden="true" />
              <strong>{o.titulo}</strong>{describe(o) && <span>{describe(o)}</span>}<span className={e.pendiente ? 'pendiente' : ''}>{e.texto}</span>
            </a>
          )
        })}
      </div></div>
      {!lista.length && <p className="ancho aviso">{q ? 'No tienes ningún cómic con ese nombre.' : formato ? 'No tienes ninguno así.' : 'Aquí todavía no hay nada.'}</p>}
    </main>
  )
}

export function Vacia() {
  const [va, pon] = useState(false)
  return (
    <main className="vacia">
      <Mascota gesto="contento" />
      <h1>Tu estantería está vacía</h1>
      <p>Soy Tomo. Apunta tus cómics y dónde los guardas, y yo te digo dónde está cada uno y qué te falta.</p>
      <a className="boton" href="#/anadir">Añadir mi primer cómic</a>
      <button className="borde" disabled={va} onClick={async () => { pon(true); try { await cargaEjemplo() } finally { pon(false) } }}>Verla con una colección de ejemplo</button>
      <a className="enlace" href="#/ajustes">Ya la tengo en otro aparato</a>
      <a className="enlace" href="#/ajustes">Recuperar una copia</a>
    </main>
  )
}
