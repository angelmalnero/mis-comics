import { useState } from 'react'
import { borraSitio, cambiaTomos, db, nuevoId } from '../lib/db'
import { dondeEsta, tengo } from '../lib/faltan'
import { conNombres } from '../lib/formatos'
import { leeRangos, rangos } from '../lib/texto'
import { ADORNOS, TIPOS_SITIO, conAdorno, piezasDe, porDonde, tipoDe } from '../lib/muebles'
import type { Adorno, Datos, Obra, Sitio, TipoSitio } from '../lib/tipos'
import { Cabeza, Hoja, Portada } from '../piezas/base'
import { Mueble, arte } from '../piezas/Mueble'
import { Vacia } from './Coleccion'

const cuenta = (n: number) => (n === 0 ? 'Vacío' : n === 1 ? '1 cómic' : `${n} cómics`)

/** La pantalla principal: tus muebles y cajas, con los cómics dentro. */
export function Casa({ d: crudo }: { d: Datos }) {
  // En los lomos va el título tal cual; la edición solo se añade en las listas
  const d = conNombres(crudo)
  const [hoja, pon] = useState<'nuevo' | 'sueltos' | null>(null), [coloca, ponColoca] = useState<Obra>()
  const sueltos = d.obras.map(o => ({ o, n: dondeEsta(o, d).find(g => !g.sitio)?.numeros ?? [] })).filter(x => x.n.length), total = sueltos.reduce((n, x) => n + x.n.length, 0)
  const grupos = porDonde(d.sitios)
  if (!d.obras.length && !d.sitios.length) return <Vacia />
  return (
    <main className="casa">
      <header className="ancho letrero"><h1>Mis cómics</h1><a className="ajustes" href="#/ajustes">Ajustes</a></header>
      {!d.sitios.length && <div className="ancho primero"><p>Tus cómics están en el suelo. Pon la primera librería, vitrina o caja y ve colocándolos.</p><button className="boton" onClick={() => pon('nuevo')}>Poner el primer mueble</button></div>}
      {grupos.map(g => (
        <section className="sala" key={g.donde} aria-label={g.donde || 'Mis muebles'}>
          {g.donde && <h2 className="ancho">{g.donde}</h2>}
          <div className="suelos">{g.sitios.map(s => { const p = piezasDe(crudo, s.id), caja = !!TIPOS_SITIO[tipoDe(s.tipo)].caja; return (
            <a key={s.id} className={'sitio ' + (caja ? 'decaja' : 'demueble')} href={`#/sitio/${s.id}`}><Mueble sitio={s} piezas={p} max={4} /><span className="placa"><strong>{s.nombre}</strong><span>{cuenta(p.length)}</span></span></a>
          ) })}</div>
        </section>
      ))}
      {!!sueltos.length && <section className="sala" aria-label="Sin colocar"><div className="suelos"><button className="sitio monton" onClick={() => pon('sueltos')}>
        <span className="pila" aria-hidden="true">{sueltos.flatMap(({ o, n }) => n.slice(0, 4).map(k => ({ o, k }))).slice(0, 9).map(({ o, k }, i) => <i key={o.id + k} className={o.formato ?? 'blanda'} style={{ background: o.color, translate: `${((i * 5) % 7) - 3}% 0` }}>{o.titulo}{o.tipo === 'serie' && ` ${k}`}</i>)}</span>
        <span className="placa"><strong>Sin colocar</strong><span>{cuenta(total)}</span></span>
      </button></div></section>}
      {!!d.sitios.length && <div className="ancho masmuebles"><button className="boton" onClick={() => pon('nuevo')}>Poner otro mueble o caja</button></div>}
      {hoja === 'nuevo' && <EditaSitio d={d} cierra={() => pon(null)} />}
      {hoja === 'sueltos' && !coloca && <Hoja titulo="Sin colocar" cierra={() => pon(null)}>
        {!sueltos.length && <p>Ya está todo en su sitio.</p>}
        <ul className="lista">{sueltos.map(({ o, n }) => <li key={o.id}><a href={`#/obra/${o.id}`}><b>{o.titulo}</b><br />{o.tipo === 'unico' ? 'Tomo único' : rangos(n)}</a><button className="borde" onClick={() => ponColoca(o)}>Colocar</button></li>)}</ul>
      </Hoja>}
      {coloca && <EligeSitio d={d} obra={coloca} mios={sueltos.find(x => x.o.id === coloca.id)?.n ?? []} cierra={() => ponColoca(undefined)} />}
    </main>
  )
}

function propuesta(d: Datos, tipo: TipoSitio) {
  const n = TIPOS_SITIO[tipo].corto
  let i = 1
  while (d.sitios.some(s => s.nombre.toLowerCase() === `${n} ${i}`.toLowerCase())) i++
  return `${n} ${i}`
}

export function EditaSitio({ d, sitio, cierra, alCrear }: { d: Datos; sitio?: Sitio; cierra: () => void; alCrear?: (id: string) => void }) {
  const [tipo, ponTipo] = useState<TipoSitio>(sitio?.tipo ?? 'madera'), [nombre, ponNombre] = useState(sitio?.nombre ?? propuesta(d, 'madera')), [donde, ponDonde] = useState(sitio?.donde ?? '')
  const [mano, ponMano] = useState(!!sitio), [mal, ponMal] = useState(''), [borra, ponBorra] = useState(false)
  const muestra = d.obras.filter(o => tengo(o, d.tomos).length).slice(0, 9).map(obra => ({ obra, tomo: d.tomos.find(t => t.obraId === obra.id && t.loTengo)! }))
  const guarda = async () => {
    const n = nombre.trim()
    if (!n) return ponMal('Ponle un nombre para poder encontrarla.')
    if (d.sitios.some(s => s.id !== sitio?.id && s.nombre.toLowerCase() === n.toLowerCase())) return ponMal(`Ya tienes «${n}». Ponle otro nombre.`)
    const id = sitio?.id ?? nuevoId()
    const datos = { nombre: n, tipo, donde: donde.trim() }
    // Editar no toca los adornos ni nada más que tenga el sitio
    if (sitio) await db.sitios.update(id, datos)
    else await db.sitios.add({ id, ...datos, creado: Date.now() })
    cierra(); alCrear?.(id)
  }
  return (
    <Hoja titulo={sitio ? 'Editar mueble' : 'Mueble nuevo'} cierra={cierra}>
      <fieldset><legend>¿Cómo es?</legend><div className="tipos">
        {(Object.keys(TIPOS_SITIO) as TipoSitio[]).map(t => <button type="button" key={t} aria-pressed={tipo === t} onClick={() => { ponTipo(t); if (!mano) ponNombre(propuesta(d, t)) }}><Mueble sitio={{ tipo: t, nombre: '' }} piezas={muestra} min={2} max={2} />{TIPOS_SITIO[t].nombre}</button>)}
      </div></fieldset>
      <label>Nombre<input value={nombre} onChange={e => { ponNombre(e.target.value); ponMano(true) }} /></label>
      <label>¿En qué parte de la casa?<input placeholder="Trastero, salón, casa de mis padres" value={donde} onChange={e => ponDonde(e.target.value)} /></label>
      {mal && <p className="mal" role="alert">{mal}</p>}
      <button className="boton" onClick={guarda}>{sitio ? 'Guardar' : 'Crear'}</button>
      {sitio && (borra ? <div className="confirma"><p>Se quita «{sitio.nombre}». Los cómics que tiene siguen en tu colección, pero sin sitio apuntado.</p><button className="borde" onClick={async () => { await borraSitio(sitio.id); location.hash = '#/' }}>Sí, quitar</button></div> : <button className="enlace" onClick={() => ponBorra(true)}>Quitar este sitio</button>)}
    </Hoja>
  )
}

export function UnSitio({ d: crudo, id }: { d: Datos; id: string }) {
  const d = conNombres(crudo), nombre = (o: Obra) => d.obras.find(x => x.id === o.id)!.titulo
  const [hoja, pon] = useState<'meter' | 'editar' | 'frontal' | null>(null)
  const [decora, ponDecora] = useState(false), [hueco, ponHueco] = useState<Pick<Adorno, 'balda' | 'lado'> & { hay?: string }>()
  const s = d.sitios.find(x => x.id === id)
  if (!s) return <main><Cabeza titulo="Este sitio ya no está" vuelve="" /></main>
  const piezas = piezasDe(crudo, id), obras = [...new Set(piezas.map(p => p.obra))], tipo = tipoDe(s.tipo), caja = !!TIPOS_SITIO[tipo].caja
  const guarda = (c: Partial<Sitio>) => db.sitios.update(s.id, c)
  const adorna = async (que?: string) => { await guarda({ adornos: conAdorno(s.adornos, hueco!.balda, hueco!.lado, que) }); ponHueco(undefined) }
  return (
    <main>
      <Cabeza titulo={s.nombre} vuelve=""><p>{[TIPOS_SITIO[tipo].nombre, s.donde, cuenta(piezas.length)].filter(Boolean).join(', ')}</p></Cabeza>
      <div className="ancho unsitio">
        <div className={'vista' + (caja ? ' decaja' : '')}><div><Mueble sitio={s} piezas={piezas} enlaces={!decora} decora={decora && !caja ? (balda, lado, hay) => ponHueco({ balda, lado, hay: hay?.que }) : undefined} /></div></div>
        <div>
          <div className="botones"><button className="boton" onClick={() => pon('meter')}>Meter cómics</button><button className="borde" aria-pressed={caja ? undefined : decora} onClick={() => (caja ? pon('frontal') : ponDecora(!decora))}>{decora ? 'Ya está' : 'Decorar'}</button><button className="borde" onClick={() => pon('editar')}>Editar</button></div>
          {decora && <div className="decorando"><p>Toca un hueco con + para poner un adorno. Los cómics se apartan solos.</p>{tipo !== 'vitrina' && <label className="marca"><input type="checkbox" checked={!!s.luz} onChange={e => guarda({ luz: e.target.checked || undefined })} />Luz en las baldas</label>}</div>}
          {!piezas.length && <p className="aviso">Está vacío. Pulsa «Meter cómics» y elige qué guardas aquí.</p>}
          <ul className="lista contenido">{obras.map(o => { const n = piezas.filter(p => p.obra === o).map(p => p.tomo.numero); return (
            <li key={o.id}><a href={`#/obra/${o.id}/${n[0]}`}><b>{nombre(o)}</b><span>{o.tipo === 'unico' ? 'Tomo único' : (n.length === 1 ? 'Tomo ' : 'Tomos ') + rangos(n)}</span></a><button className="plano" onClick={() => cambiaTomos(o.id, n, { sitioId: undefined })}>Sacar</button></li>
          ) })}</ul>
        </div>
      </div>
      {hoja === 'meter' && <Meter d={d} sitio={s} cierra={() => pon(null)} />}
      {hoja === 'editar' && <EditaSitio d={d} sitio={s} cierra={() => pon(null)} />}
      {hueco && <Hoja titulo={hueco.hay ? 'Cambiar el adorno' : 'Poner un adorno'} cierra={() => ponHueco(undefined)}>
        <div className="tipos adornos">{Object.entries(ADORNOS).map(([k, a]) => <button key={k} aria-pressed={hueco.hay === k} onClick={() => adorna(k)}><img src={arte('a-' + k)} alt="" />{a.nombre}</button>)}</div>
        {hueco.hay && <button className="borde" onClick={() => adorna()}>Quitar el adorno</button>}
      </Hoja>}
      {hoja === 'frontal' && <Hoja titulo="Portada en la caja" cierra={() => pon(null)}>
        <p>{obras.length ? 'Elige qué portada va pegada en el frente.' : 'Mete algún cómic y podrás pegar su portada en el frente.'}</p>
        <div className="tipos pegatinas">{obras.map(o => <button key={o.id} aria-pressed={s.frontal === o.id} onClick={() => { guarda({ frontal: o.id }); pon(null) }}><Portada obra={o} src={o.portada ?? piezas.find(p => p.obra === o)?.tomo.portada} />{nombre(o)}</button>)}</div>
        {s.frontal && <button className="borde" onClick={() => { guarda({ frontal: undefined }); pon(null) }}>Dejar la caja lisa</button>}
      </Hoja>}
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
      <div className="tipos">{d.sitios.map(s => <button key={s.id} onClick={() => guarda(s.id)}><Mueble sitio={s} piezas={piezasDe(d, s.id)} min={2} max={2} />{s.nombre}</button>)}</div>
      <button className="borde" onClick={() => ponCrea(true)}>Crear otra caja o estantería</button>
      <button className="enlace" onClick={() => guarda(undefined)}>Dejarlo sin sitio</button>
    </Hoja>
  )
}
