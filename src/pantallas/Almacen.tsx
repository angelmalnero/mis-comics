import { useState } from 'react'
import { borraSitio, cambiaTomos, db, nuevoId } from '../lib/db'
import { dondeEsta, tengo } from '../lib/faltan'
import { leeRangos, rangos } from '../lib/texto'
import { TIPOS_SITIO, type Datos, type Obra, type Sitio, type TipoSitio } from '../lib/tipos'
import { Cabeza, Hoja } from '../piezas/base'
import { Mueble, type Pieza } from '../piezas/Mueble'

export const piezasDe = (d: Datos, id: string): Pieza[] =>
  d.obras.flatMap(obra => d.tomos.filter(t => t.obraId === obra.id && t.loTengo && t.sitioId === id).sort((a, b) => a.numero - b.numero).map(tomo => ({ obra, tomo })))

const cuenta = (n: number) => (n === 0 ? 'Vacío' : n === 1 ? '1 cómic' : `${n} cómics`)

export function Almacen({ d }: { d: Datos }) {
  const [nuevo, pon] = useState(false)
  const sueltos = d.obras.map(o => ({ o, n: dondeEsta(o, d).find(g => !g.sitio)?.numeros ?? [] })).filter(x => x.n.length)
  return (
    <main>
      <Cabeza titulo="Almacén"><p>Tus estanterías y cajas, con lo que hay en cada una.</p></Cabeza>
      <div className="ancho">
        {!d.sitios.length && <p className="aviso">Todavía no hay ningún sitio. Crea una caja o una estantería y ve metiendo cómics.</p>}
        <div className="sitios">
          {d.sitios.map(s => { const p = piezasDe(d, s.id); return (
            <a key={s.id} className="sitio" href={`#/sitio/${s.id}`}><Mueble sitio={s} piezas={p} /><strong>{s.nombre}</strong><span>{[s.donde, cuenta(p.length)].filter(Boolean).join(', ')}</span></a>
          ) })}
        </div>
        <button className="boton" onClick={() => pon(true)}>Nueva caja o estantería</button>
        {!!sueltos.length && <section className="tramo"><h2>Sin sitio apuntado</h2><ul className="lista">{sueltos.map(({ o, n }) => <li key={o.id}><a href={`#/obra/${o.id}`}><b>{o.titulo}</b></a><span>{o.tipo === 'unico' ? '' : rangos(n)}</span></li>)}</ul></section>}
      </div>
      {nuevo && <EditaSitio d={d} cierra={() => pon(false)} />}
    </main>
  )
}

const NOMBRE: Record<TipoSitio, string> = { madera: 'Estantería', metal: 'Estantería', vitrina: 'Vitrina', carton: 'Caja', larga: 'Caja' }
function propuesta(d: Datos, tipo: TipoSitio) {
  let i = 1
  while (d.sitios.some(s => s.nombre.toLowerCase() === `${NOMBRE[tipo]} ${i}`.toLowerCase())) i++
  return `${NOMBRE[tipo]} ${i}`
}

export function EditaSitio({ d, sitio, cierra, alCrear }: { d: Datos; sitio?: Sitio; cierra: () => void; alCrear?: (id: string) => void }) {
  const [tipo, ponTipo] = useState<TipoSitio>(sitio?.tipo ?? 'carton'), [nombre, ponNombre] = useState(sitio?.nombre ?? propuesta(d, 'carton')), [donde, ponDonde] = useState(sitio?.donde ?? '')
  const [mano, ponMano] = useState(!!sitio), [mal, ponMal] = useState(''), [borra, ponBorra] = useState(false)
  const muestra = d.obras.filter(o => tengo(o, d.tomos).length).slice(0, 6).map(obra => ({ obra, tomo: d.tomos.find(t => t.obraId === obra.id && t.loTengo)! }))
  const guarda = async () => {
    const n = nombre.trim()
    if (!n) return ponMal('Ponle un nombre para poder encontrarla.')
    if (d.sitios.some(s => s.id !== sitio?.id && s.nombre.toLowerCase() === n.toLowerCase())) return ponMal(`Ya tienes «${n}». Ponle otro nombre.`)
    const id = sitio?.id ?? nuevoId()
    await db.sitios.put({ id, nombre: n, tipo, donde: donde.trim(), creado: sitio?.creado ?? Date.now() })
    cierra(); alCrear?.(id)
  }
  return (
    <Hoja titulo={sitio ? 'Editar sitio' : 'Nuevo sitio'} cierra={cierra}>
      <fieldset><legend>¿Cómo es?</legend><div className="tipos">
        {(Object.keys(TIPOS_SITIO) as TipoSitio[]).map(t => <button type="button" key={t} aria-pressed={tipo === t} onClick={() => { ponTipo(t); if (!mano) ponNombre(propuesta(d, t)) }}><Mueble sitio={{ tipo: t, nombre: '' }} piezas={muestra} />{TIPOS_SITIO[t]}</button>)}
      </div></fieldset>
      <label>Nombre<input value={nombre} onChange={e => { ponNombre(e.target.value); ponMano(true) }} /></label>
      <label>¿En qué parte de la casa?<input placeholder="Trastero, salón, casa de mis padres" value={donde} onChange={e => ponDonde(e.target.value)} /></label>
      {mal && <p className="mal" role="alert">{mal}</p>}
      <button className="boton" onClick={guarda}>{sitio ? 'Guardar' : 'Crear'}</button>
      {sitio && (borra ? <div className="confirma"><p>Se quita «{sitio.nombre}». Los cómics que tiene siguen en tu colección, pero sin sitio apuntado.</p><button className="borde" onClick={async () => { await borraSitio(sitio.id); location.hash = '#/almacen' }}>Sí, quitar</button></div> : <button className="enlace" onClick={() => ponBorra(true)}>Quitar este sitio</button>)}
    </Hoja>
  )
}

export function UnSitio({ d, id }: { d: Datos; id: string }) {
  const [hoja, pon] = useState<'meter' | 'editar' | null>(null)
  const s = d.sitios.find(x => x.id === id)
  if (!s) return <main><Cabeza titulo="Este sitio ya no está" vuelve="almacen" /></main>
  const piezas = piezasDe(d, id), obras = [...new Set(piezas.map(p => p.obra))]
  return (
    <main>
      <Cabeza titulo={s.nombre} vuelve="almacen"><p>{[TIPOS_SITIO[s.tipo], s.donde, cuenta(piezas.length)].filter(Boolean).join(', ')}</p></Cabeza>
      <div className="ancho unsitio">
        <Mueble sitio={s} piezas={piezas} grande />
        <div>
          <div className="botones"><button className="boton" onClick={() => pon('meter')}>Meter cómics</button><button className="borde" onClick={() => pon('editar')}>Editar</button></div>
          {!piezas.length && <p className="aviso">Está vacío. Pulsa «Meter cómics» y elige qué guardas aquí.</p>}
          <ul className="lista contenido">{obras.map(o => { const n = piezas.filter(p => p.obra === o).map(p => p.tomo.numero); return (
            <li key={o.id}><a href={`#/obra/${o.id}/${n[0]}`}><b>{o.titulo}</b><span>{o.tipo === 'unico' ? 'Tomo único' : (n.length === 1 ? 'Tomo ' : 'Tomos ') + rangos(n)}</span></a><button className="plano" onClick={() => cambiaTomos(o.id, n, { sitioId: undefined })}>Sacar</button></li>
          ) })}</ul>
        </div>
      </div>
      {hoja === 'meter' && <Meter d={d} sitio={s} cierra={() => pon(null)} />}
      {hoja === 'editar' && <EditaSitio d={d} sitio={s} cierra={() => pon(null)} />}
    </main>
  )
}

function Meter({ d, sitio, cierra }: { d: Datos; sitio: Sitio; cierra: () => void }) {
  const [obra, pon] = useState<Obra>()
  const lista = d.obras.map(o => ({ o, n: d.tomos.filter(t => t.obraId === o.id && t.loTengo && t.sitioId !== sitio.id).map(t => t.numero) })).filter(x => x.n.length)
  if (obra) return <EligeTomos obra={obra} mios={lista.find(x => x.o.id === obra.id)?.n ?? []} titulo={`${obra.titulo} a ${sitio.nombre}`} guarda={async n => { await cambiaTomos(obra.id, n, { sitioId: sitio.id }); cierra() }} cierra={cierra} />
  return (
    <Hoja titulo={`Meter en ${sitio.nombre}`} cierra={cierra}>
      {!lista.length && <p>No te quedan cómics por meter aquí.</p>}
      <ul className="lista">{lista.map(({ o, n }) => <li key={o.id}><span><b>{o.titulo}</b><br />{o.tipo === 'unico' ? 'Tomo único' : rangos(n)}</span><span className="botones">
        {o.tipo === 'serie' && n.length > 1 && <button className="plano" onClick={() => pon(o)}>Elegir</button>}
        <button className="borde" onClick={() => cambiaTomos(o.id, n, { sitioId: sitio.id })}>{n.length > 1 ? 'Todos' : 'Meter'}</button></span></li>)}</ul>
    </Hoja>
  )
}

function EligeTomos({ mios, titulo, guarda, cierra }: { obra: Obra; mios: number[]; titulo: string; guarda: (n: number[]) => void; cierra: () => void }) {
  const [txt, pon] = useState(''), n = leeRangos(txt), bien = !!n?.length && n.every(x => mios.includes(x))
  return (
    <Hoja titulo={titulo} cierra={cierra}>
      <label>¿Qué tomos?<input inputMode="text" placeholder="1-6, 8" value={txt} onChange={e => pon(e.target.value)} /></label>
      <p>Puedes elegir entre {rangos(mios)}.</p>
      {txt && !bien && <p className="mal" role="alert">Escríbelos así: 1-6, 8. Solo valen los que tienes.</p>}
      <button className="boton" disabled={!bien} onClick={() => guarda(n!)}>Guardar aquí</button>
    </Hoja>
  )
}

export function EligeSitio({ d, obra, mios, numero, cierra }: { d: Datos; obra: Obra; mios: number[]; numero?: number; cierra: () => void }) {
  const [solo, ponSolo] = useState(false), [crea, ponCrea] = useState(false)
  const cuales = solo && numero ? [numero] : mios
  const guarda = async (sitioId?: string) => { await cambiaTomos(obra.id, cuales, { sitioId }); cierra() }
  if (crea) return <EditaSitio d={d} cierra={() => ponCrea(false)} alCrear={guarda} />
  return (
    <Hoja titulo="¿Dónde lo guardas?" cierra={cierra}>
      {numero && mios.length > 1 && <div className="segmento"><button aria-pressed={!solo} onClick={() => ponSolo(false)}>Todos los que tengo</button><button aria-pressed={solo} onClick={() => ponSolo(true)}>Solo el {numero}</button></div>}
      <div className="tipos">{d.sitios.map(s => <button key={s.id} onClick={() => guarda(s.id)}><Mueble sitio={s} piezas={piezasDe(d, s.id)} />{s.nombre}</button>)}</div>
      <button className="borde" onClick={() => ponCrea(true)}>Crear otra caja o estantería</button>
      <button className="enlace" onClick={() => guarda(undefined)}>Dejarlo sin sitio</button>
    </Hoja>
  )
}
