import { useState, type CSSProperties } from 'react'
import { cambiaTomos } from '../lib/db'
import { dondeEsta, faltan } from '../lib/faltan'
import { preparaPedido, type Pedido as P } from '../lib/pedido'
import { euros, rangos } from '../lib/texto'
import type { Datos } from '../lib/tipos'
import { avisa, celebra } from '../piezas/Aviso'
import { Cabeza, Letrero, Libro } from '../piezas/base'

const habitual = (d: Datos, id: string) => { const o = d.obras.find(x => x.id === id)!; return dondeEsta(o, d).filter(g => g.sitio).sort((a, b) => b.numeros.length - a.numeros.length)[0]?.sitio?.id }

export function Faltan({ d }: { d: Datos }) {
  // Lo recién tachado sigue a la vista para poder deshacerlo
  const [tachados, pon] = useState<Record<string, true>>({})
  const lista = d.obras.map(o => ({ o, f: faltan(o, d.tomos), ver: [...new Set([...faltan(o, d.tomos), ...d.tomos.filter(t => t.obraId === o.id && tachados[t.id]).map(t => t.numero)])].sort((a, b) => a - b) })).filter(x => x.ver.length).sort((a, b) => a.ver.length - b.ver.length)
  const total = lista.reduce((s, x) => s + x.f.length, 0)
  return (
    <main>
      <Letrero titulo={total ? `Te ${total === 1 ? 'falta' : 'faltan'} ${total}` : 'No te falta ninguno'} />
      <div className="ancho">
        {!!total && <div className="fila sep antes"><p>Toca un número cuando lo compres.</p><a className="boton" href="#/pedido">Preparar un pedido</a></div>}
        <div className="listafaltan">{lista.map(({ o, f, ver }) => (
          <section className="faltan tarjeta" key={o.id}>
            <a className="flibro" href={`#/obra/${o.id}`} aria-label={o.titulo}><Libro obra={o} grosor={14} /></a>
            <div><h2 className="normal">{o.titulo}</h2><p className={f.length ? 'pendiente' : 'listo'}>{f.length ? (o.tipo === 'unico' ? 'Tomo único' : `Faltan ${f.length} de ${o.total}`) : 'Completa'}</p>
              <div className="numeros">{ver.map(n => { const ya = !f.includes(n); return (
                <button key={n} aria-pressed={ya} aria-label={`${o.titulo}, tomo ${n}, ${ya ? 'comprado' : 'te falta'}`} onClick={async () => { await cambiaTomos(o.id, [n], { loTengo: !ya, sitioId: ya ? undefined : habitual(d, o.id) }); pon(v => ({ ...v, [`${o.id}:${n}`]: true })); if (!ya && f.length === 1 && o.tipo === 'serie') { celebra(); avisa(`¡${o.titulo}, completa!`, undefined, true) } }}>{o.tipo === 'unico' ? 'Ya' : n}{ya && <svg viewBox="0 0 48 58" aria-hidden="true"><path pathLength={1} d="M8 44 40 14" /></svg>}</button>
              ) })}</div>
            </div>
          </section>
        ))}</div>
        {!lista.length && <p className="aviso">Cuando una serie tenga huecos, aparecerán aquí para que los lleves a la tienda.</p>}
      </div>
    </main>
  )
}

export function Pedido({ d }: { d: Datos }) {
  const [e, pon] = useState(30)
  const p = preparaPedido(d, Math.round((e || 0) * 100))
  return (
    <main>
      <Cabeza titulo="Pedido del mes" vuelve="faltan"><p>Dime cuánto quieres gastar y te digo qué compraría yo.</p></Cabeza>
      <div className="ancho pedidos">
        <div className="segmento cuatro">{[20, 30, 50, 80].map(x => <button key={x} aria-pressed={e === x} onClick={() => pon(x)}>{x} €</button>)}</div>
        <label className="otracantidad">Otra cantidad<input type="number" inputMode="decimal" min={0} max={500} value={e || ''} onChange={x => pon(Math.min(500, Math.max(0, +x.target.value)))} /></label>
        <ListaPedido d={d} p={p} />
      </div>
    </main>
  )
}

export function ListaPedido({ d, p }: { d: Datos; p: P }) {
  const [hecho, pon] = useState(false)
  if (hecho) return <p className="aviso">Apuntados. Ya cuentan como tuyos.</p>
  return (
    <div className="pedido">
      {p.compras.map((c, i) => (
        <div className="compra" key={c.obra.id + c.numeros} style={{ '--i': i } as CSSProperties}>
          <a className="flibro chico" href={`#/obra/${c.obra.id}/${c.numeros[0]}`} aria-label={c.obra.titulo}><Libro obra={c.obra} grosor={9} /></a>
          <div><b>{c.obra.titulo}{c.obra.tipo === 'serie' && ` ${rangos(c.numeros)}`}</b><span>{c.motivo}</span><a className="enlace" target="_blank" rel="noreferrer" href={`https://www.panini.es/shp_esp_es/catalogsearch/result/?q=${encodeURIComponent(`${c.obra.titulo} ${c.obra.tipo === 'serie' ? c.numeros[0] : ''}`.trim())}`}>Buscar en Panini</a></div>
          <strong>{euros(c.precio)}</strong>
        </div>
      ))}
      {!!p.compras.length && <><div className="suma"><span>Total, sin envío</span><strong>{euros(p.total)}</strong></div>
        <button className="boton" onClick={async () => { for (const c of p.compras) await cambiaTomos(c.obra.id, c.numeros, { loTengo: true, sitioId: habitual(d, c.obra.id) }); pon(true) }}>Ya me ha llegado</button></>}
      {!p.compras.length && !p.sinPrecio.length && <p className="aviso">Con esa cantidad no llega para ninguno de los que te faltan.</p>}
      {!!p.sinPrecio.length && <div className="sinprecio"><b>Sin precio, no los puedo contar</b><ul className="lista">{p.sinPrecio.map(o => <li key={o.id}><a href={`#/obra/${o.id}`}>{o.titulo}</a><span>Ponlo en Editar</span></li>)}</ul></div>}
    </div>
  )
}
