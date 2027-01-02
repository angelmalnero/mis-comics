import { useEffect, useRef, useState } from 'react'
import { busca } from '../lib/busca'
import { borraSitio, cambiaTomos, db, mudaSala, nuevoId } from '../lib/db'
import { dondeEsta, tengo } from '../lib/faltan'
import { conNombres } from '../lib/formatos'
import { leeRangos, rangos } from '../lib/texto'
import { ADORNOS, TIPOS_SITIO, conAdorno, piezasDe, porDonde, tipoDe, type Pieza } from '../lib/muebles'
import { salaDe } from '../lib/salas'
import type { Adorno, Datos, Obra, Sitio, TipoSitio } from '../lib/tipos'
import { avisa } from '../piezas/Aviso'
import { Cabeza, Hoja, Icono, Letrero, Portada, useViva } from '../piezas/base'
import { Cuarto, Suelo, ambiente, cuenta } from '../piezas/Cuarto'
import { Mueble, arte } from '../piezas/Mueble'
import { Noche } from '../piezas/Noche'
import { Vacia } from './Coleccion'

let yaEntro = false

/** La pantalla principal: tus muebles y cajas, con los cómics dentro. */
export function Casa({ d: crudo }: { d: Datos }) {
  // En los lomos va el título tal cual; la edición solo se añade en las listas
  const d = conNombres(crudo)
  const [nuevo, ponNuevo] = useState<string>(), [sueltos, ponSueltos] = useState(false), [entra] = useState(() => { const e = !yaEntro; yaEntro = true; return e })
  const sin = sinColocar(d), total = sin.reduce((n, x) => n + x.n.length, 0)
  if (!d.obras.length && !d.sitios.length) return <Vacia />
  const casa = porDonde(d.sitios)
  const salas = casa.map(g => (
    <section className="sala" key={g.donde} aria-label={g.donde || 'Mis muebles'}>
      <div className="ancho rotulo"><h2>{g.donde || 'Mis muebles'}</h2><a href={`#/sala/${encodeURIComponent(g.donde)}`}><Icono que="pincel" />Decorar</a></div>
      <Cuarto d={crudo} donde={g.donde} sitios={g.sitios}>
        <button className="sitio otro" onClick={() => ponNuevo(g.donde)}><span><Icono que="mas" /><span>Poner otro mueble</span></span></button>
      </Cuarto>
    </section>
  ))
  return (
    <main className={'casa' + (entra ? ' entra' : '')}>
      {/* La primera habitación llena lo que queda de pantalla. Si hay más, asoma el nombre de la siguiente */}
      <div className={'primera' + (casa.length > 1 ? ' haymas' : '')}>
      <Letrero titulo="Mis cómics" />
      {!!d.obras.length && <Buscador d={d} />}
      {!!total && !!d.sitios.length && <div className="ancho"><button className="porcolocar" onClick={() => ponSueltos(true)}>
        <span className="abanico" aria-hidden="true">{sin.slice(0, 3).map(({ o, n }) => <span key={o.id}><Portada obra={crudo.obras.find(x => x.id === o.id)!} numero={n[0]} /></span>)}</span>
        <span><strong>{total === 1 ? 'Un cómic sin colocar' : `${total} cómics sin colocar`}</strong><span>Elige en qué mueble van</span></span><Icono que="sigue" />
      </button></div>}
      {!d.sitios.length && <section className="sala"><div className="pasillo"><Suelo estilo={ambiente()}><div className="sitio primero"><div className="ancho"><p>Tus cómics no tienen dónde estar. Pon la primera librería, vitrina o caja y los colocamos.</p><button className="boton" onClick={() => ponNuevo('')}>Poner el primer mueble</button></div></div><Noche /></Suelo></div></section>}
      {salas[0]}
      </div>
      {salas.slice(1)}
      {nuevo !== undefined && <EditaSitio d={d} donde={nuevo} cierra={() => ponNuevo(undefined)} />}
      {sueltos && <Colocar d={d} cierra={() => ponSueltos(false)} />}
    </main>
  )
}

const sinColocar = (d: Datos) => d.obras.map(o => ({ o, n: dondeEsta(o, d).find(g => !g.sitio)?.numeros ?? [] })).filter(x => x.n.length)

/** Los cómics sin sitio, para repartirlos de uno en uno. */
function Colocar({ d, cierra }: { d: Datos; cierra: () => void }) {
  const [obra, pon] = useState<Obra>(), sin = sinColocar(d)
  if (obra) return <EligeSitio d={d} obra={obra} mios={sin.find(x => x.o.id === obra.id)?.n ?? []} cierra={() => pon(undefined)} />
  return <Hoja titulo="Sin colocar" cierra={cierra}>
    {!sin.length && <p>Ya está todo en su sitio.</p>}
    <ul className="lista">{sin.map(({ o, n }) => <li key={o.id}><span className="mini"><Portada obra={o} numero={n[0]} /></span><span className="crecido"><b>{o.titulo}</b><small>{o.tipo === 'unico' ? 'Tomo único' : rangos(n)}</small></span><button className="borde" onClick={() => pon(o)}>Colocar</button></li>)}</ul>
  </Hoja>
}

/** «¿Dónde está…?», siempre a mano. */
function Buscador({ d }: { d: Datos }) {
  const [q, pon] = useState(''), l = busca(d, q)
  return (
    <div className="ancho buscador">
      <label className="buscar"><Icono que="lupa" /><input type="search" aria-label="Buscar un cómic" placeholder="¿Dónde está…?" value={q} onChange={e => pon(e.target.value)} enterKeyHint="search" /></label>
      {!!q.trim() && <ul className="lista hallados" aria-live="polite">
        {l.map(({ obra: o, numero, donde }) => { const s = donde.find(x => x.sitio)?.sitio; return (
          <li key={o.id}><a href={`#/obra/${o.id}${numero ? '/' + numero : ''}`}><span className="mini"><Portada obra={o} numero={numero ?? 1} src={d.tomos.find(t => t.obraId === o.id && t.numero === (numero ?? 1))?.portada} /></span><span className="crecido"><b>{o.titulo}{numero ? ` ${numero}` : ''}</b>{donde.map(x => <small key={x.texto}>{x.texto}</small>)}</span></a>{s && <a className="plano" href={`#/sitio/${s.id}/${o.id}`}>Ver dónde</a>}</li>
        ) })}
        {!l.length && <li>No tienes ninguno con ese nombre.</li>}
      </ul>}
    </div>
  )
}

function propuesta(d: Datos, tipo: TipoSitio) {
  const n = TIPOS_SITIO[tipo].corto
  let i = 1
  while (d.sitios.some(s => s.nombre.toLowerCase() === `${n} ${i}`.toLowerCase())) i++
  return `${n} ${i}`
}

export function EditaSitio({ d, sitio, donde: aqui = '', cierra, alCrear }: { d: Datos; sitio?: Sitio; /** en qué habitación se está poniendo */ donde?: string; cierra: () => void; alCrear?: (id: string) => void }) {
  const [tipo, ponTipo] = useState<TipoSitio>(sitio?.tipo ?? 'madera'), [nombre, ponNombre] = useState(sitio?.nombre ?? propuesta(d, 'madera')), [donde, ponDonde] = useState(sitio?.donde ?? aqui)
  const [mano, ponMano] = useState(!!sitio), [mal, ponMal] = useState(''), [borra, ponBorra] = useState(false)
  const muestra = d.obras.filter(o => tengo(o, d.tomos).length).slice(0, 9).map(obra => ({ obra, tomo: d.tomos.find(t => t.obraId === obra.id && t.loTengo)! }))
  const habitaciones = porDonde(d.sitios).map(g => g.donde).filter(Boolean)
  const guarda = async () => {
    const n = nombre.trim()
    if (!n) return ponMal('Ponle un nombre para poder encontrarla.')
    if (d.sitios.some(s => s.id !== sitio?.id && s.nombre.toLowerCase() === n.toLowerCase())) return ponMal(`Ya tienes «${n}». Ponle otro nombre.`)
    const id = sitio?.id ?? nuevoId()
    const datos = { nombre: n, tipo, donde: donde.trim() }
    // Editar no toca los adornos ni nada más que tenga el sitio
    if (sitio) { await db.sitios.update(id, datos); await mudaSala(sitio.donde, datos.donde) }
    else await db.sitios.add({ id, ...datos, creado: Date.now() })
    if (!sitio) avisa(`${n}, en su sitio`)
    cierra(); alCrear?.(id)
  }
  return (
    <Hoja titulo={sitio ? 'Editar mueble' : 'Mueble nuevo'} cierra={cierra}>
      <fieldset><legend>¿Cómo es?</legend><div className="tipos">
        {(Object.keys(TIPOS_SITIO) as TipoSitio[]).map(t => <button type="button" key={t} aria-pressed={tipo === t} onClick={() => { ponTipo(t); if (!mano) ponNombre(propuesta(d, t)) }}><Mueble sitio={{ tipo: t, nombre: '' }} piezas={muestra} min={2} max={2} />{TIPOS_SITIO[t].nombre}</button>)}
      </div></fieldset>
      <label>Nombre<input value={nombre} onChange={e => { ponNombre(e.target.value); ponMano(true) }} /></label>
      <label>¿En qué parte de la casa?<input placeholder="Trastero, salón, casa de mis padres" value={donde} onChange={e => ponDonde(e.target.value)} /></label>
      {habitaciones.length > 0 && <div className="pastillas">{habitaciones.map(h => <button type="button" key={h} aria-pressed={donde.trim().toLowerCase() === h.toLowerCase()} onClick={() => ponDonde(h)}>{h}</button>)}</div>}
      {mal && <p className="mal" role="alert">{mal}</p>}
      <button className="boton" onClick={guarda}>{sitio ? 'Guardar' : 'Crear'}</button>
      {sitio && (borra ? <div className="confirma"><p>Se quita «{sitio.nombre}». Los cómics que tiene siguen en tu colección, pero sin sitio apuntado.</p><button className="borde" onClick={async () => { await borraSitio(sitio.id); location.hash = '#/' }}>Sí, quitar</button></div> : <button className="enlace" onClick={() => ponBorra(true)}>Quitar este sitio</button>)}
    </Hoja>
  )
}

export function UnSitio({ d: crudo, id, busca: buscada }: { d: Datos; id: string; busca?: string }) {
  const d = conNombres(crudo), nombre = (o: Obra) => d.obras.find(x => x.id === o.id)!.titulo
  const adornar = buscada === 'decorar', deCaja = !!TIPOS_SITIO[tipoDe(crudo.sitios.find(x => x.id === id)?.tipo ?? '')].caja
  const [hoja, pon] = useState<'meter' | 'editar' | 'frontal' | 'mover' | null>(adornar && deCaja ? 'frontal' : null)
  const [decora, ponDecora] = useState(adornar && !deCaja), [hueco, ponHueco] = useState<Pick<Adorno, 'balda' | 'lado'> & { hay?: string }>()
  const [fuera, ponFuera] = useState<string>(), [brilla, ponBrilla] = useState(adornar ? undefined : buscada), vista = useRef<HTMLDivElement>(null), viva = useViva('sitio:' + id)
  // Viene de buscar un cómic: se enseña dónde está y luego se encienden los demás
  useEffect(() => {
    if (!buscada || adornar) return
    const t = setTimeout(() => vista.current?.querySelector('.esta')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350), u = setTimeout(() => ponBrilla(undefined), 3200)
    return () => { clearTimeout(t); clearTimeout(u) }
  }, [])
  const s = d.sitios.find(x => x.id === id)
  if (!s) return <main><Cabeza titulo="Este sitio ya no está" vuelve="" /></main>
  const piezas = piezasDe(crudo, id), obras = [...new Set(piezas.map(p => p.obra))], tipo = tipoDe(s.tipo), caja = !!TIPOS_SITIO[tipo].caja, sacado = piezas.find(p => p.tomo.id === fuera)
  const guarda = (c: Partial<Sitio>) => db.sitios.update(s.id, c)
  const adorna = async (que?: string) => { await guarda({ adornos: conAdorno(s.adornos, hueco!.balda, hueco!.lado, que) }); ponHueco(undefined) }
  const saca = async (o: Obra, n: number[]) => { await cambiaTomos(o.id, n, { sitioId: undefined }); avisa(`${nombre(o)}, fuera de ${s.nombre}`, () => cambiaTomos(o.id, n, { sitioId: s.id })) }
  return (
    <main className={sacado ? 'consacado' : ''}>
      <Cabeza titulo={s.nombre} vuelve=""><p>{[TIPOS_SITIO[tipo].nombre, s.donde, cuenta(piezas.length)].filter(Boolean).join(', ')}</p></Cabeza>
      <div className="ancho unsitio">
        <div className="botones mandos">{!decora && <button className="boton" onClick={() => pon('meter')}><Icono que="meter" />Meter cómics</button>}<button className={decora ? 'boton' : 'borde'} onClick={() => { ponFuera(undefined); if (caja) pon('frontal'); else ponDecora(!decora) }}><Icono que={decora ? 'bien' : 'pincel'} />{decora ? 'Ya está' : 'Decorar'}</button>{!decora && <button className="borde" onClick={() => pon('editar')}><Icono que="lapiz" />Editar</button>}</div>
        <div ref={vista} className={'vista' + (caja ? ' decaja' : '') + (decora ? ' condecora' : '')} style={ambiente(salaDe(d, s.donde))} onClick={e => { if (!(e.target as Element).closest('button')) ponFuera(undefined) }}><div><div className="crece" style={viva}>
          <Mueble sitio={s} piezas={piezas} alTocar={decora ? undefined : p => ponFuera(fuera === p.tomo.id ? undefined : p.tomo.id)} fuera={fuera} busca={brilla} decora={decora && !caja ? (balda, lado, hay) => ponHueco({ balda, lado, hay: hay?.que }) : undefined} />
        </div></div><Noche /></div>
        <div className="contodo">
          {decora ? <div className="tarjeta decorando"><p>Toca un <b>+</b> para poner un adorno. Los cómics se apartan solos.</p>{tipo !== 'vitrina' && <label className="marca interruptor"><span>Luz en las baldas</span><input type="checkbox" checked={!!s.luz} onChange={e => guarda({ luz: e.target.checked || undefined })} /></label>}<a className="enlace" href={`#/sala/${encodeURIComponent(s.donde)}`}>Decorar la habitación</a></div> : <>
          {!piezas.length && <p className="aviso">Está vacío. Pulsa «Meter cómics» y elige qué guardas aquí.</p>}
          {!!piezas.length && <ul className="lista contenido tarjeta">{obras.map(o => { const n = piezas.filter(p => p.obra === o).map(p => p.tomo.numero); return (
            <li key={o.id}><a href={`#/obra/${o.id}/${n[0]}`}><span className="mini"><Portada obra={o} src={o.portada ?? piezas.find(p => p.obra === o)?.tomo.portada} /></span><span className="crecido"><b>{nombre(o)}</b><small>{o.tipo === 'unico' ? 'Tomo único' : (n.length === 1 ? 'Tomo ' : 'Tomos ') + rangos(n)}</small></span></a><button className="plano" onClick={() => saca(o, n)}>Sacar</button></li>
          ) })}</ul>}</>}
        </div>
      </div>
      {sacado && !decora && <Sacado key={sacado.tomo.id} p={sacado} titulo={nombre(sacado.obra)} mueve={() => pon('mover')} cierra={() => ponFuera(undefined)} />}
      {hoja === 'mover' && sacado && <EligeSitio d={d} obra={d.obras.find(o => o.id === sacado.obra.id)!} mios={piezas.filter(p => p.obra === sacado.obra).map(p => p.tomo.numero)} numero={sacado.tomo.numero} solo cierra={() => { pon(null); ponFuera(undefined) }} />}
      {hoja === 'meter' && <Meter d={d} sitio={s} cierra={() => pon(null)} />}
      {hoja === 'editar' && <EditaSitio d={d} sitio={s} cierra={() => pon(null)} />}
      {hueco && <Hoja titulo={hueco.hay ? 'Cambiar el adorno' : 'Poner un adorno'} cierra={() => ponHueco(undefined)}>
        <div className="tipos adornos">{Object.entries(ADORNOS).map(([k, a]) => <button key={k} aria-pressed={hueco.hay === k} onClick={() => adorna(k)}><img src={arte('a-' + k)} alt="" />{a.nombre}</button>)}</div>
        {hueco.hay && <button className="borde" onClick={() => adorna()}>Quitar el adorno</button>}
      </Hoja>}
      {hoja === 'frontal' && <Hoja titulo="Decorar la caja" cierra={() => pon(null)}>
        <p>{obras.length ? 'Elige qué portada va pegada en el frente.' : 'Mete algún cómic y podrás pegar su portada en el frente.'}</p>
        <div className="tipos pegatinas">{obras.map(o => <button key={o.id} aria-pressed={s.frontal === o.id} onClick={() => { guarda({ frontal: o.id }); pon(null) }}><Portada obra={o} src={o.portada ?? piezas.find(p => p.obra === o)?.tomo.portada} />{nombre(o)}</button>)}</div>
        {s.frontal && <button className="borde" onClick={() => { guarda({ frontal: undefined }); pon(null) }}>Dejar la caja lisa</button>}
        <a className="enlace" href={`#/sala/${encodeURIComponent(s.donde)}`}>Decorar la habitación</a>
      </Hoja>}
    </main>
  )
}

/** El cómic que has sacado de la balda, en la mano. */
function Sacado({ p: { obra, tomo }, titulo, mueve, cierra }: { p: Pieza; titulo: string; mueve: () => void; cierra: () => void }) {
  const viva = useViva('obra:' + obra.id)
  return (
    <div className="sacado" role="region" aria-label="Cómic elegido">
      <a href={`#/obra/${obra.id}/${tomo.numero}`} className="enmano" style={viva} aria-label={`Ver ${titulo}`}><Portada obra={obra} numero={tomo.numero} src={tomo.portada} /></a>
      <div><strong>{titulo}</strong><span>{[obra.tipo === 'serie' && `Tomo ${tomo.numero}`, tomo.leido && 'leído', tomo.nota && `${tomo.nota} de 5`].filter(Boolean).join(', ')}</span>
        <div className="botones"><a className="boton" href={`#/obra/${obra.id}/${tomo.numero}`}>Ver ficha</a><button className="borde" onClick={mueve}>Mover</button></div></div>
      <button className="redondo" aria-label="Devolver a la balda" onClick={cierra}><Icono que="cruz" /></button>
    </div>
  )
}

function Meter({ d, sitio, cierra }: { d: Datos; sitio: Sitio; cierra: () => void }) {
  const [obra, pon] = useState<Obra>()
  const lista = d.obras.map(o => ({ o, n: d.tomos.filter(t => t.obraId === o.id && t.loTengo && t.sitioId !== sitio.id).map(t => t.numero) })).filter(x => x.n.length)
  if (obra) return <EligeTomos obra={obra} mios={lista.find(x => x.o.id === obra.id)?.n ?? []} titulo={`${obra.titulo} a ${sitio.nombre}`} guarda={async n => { await cambiaTomos(obra.id, n, { sitioId: sitio.id }); cierra() }} cierra={cierra} />
  return (
    <Hoja titulo={`Meter en ${sitio.nombre}`} cierra={cierra}>
      {!lista.length && <p>No te quedan cómics por meter aquí.</p>}
      <ul className="lista">{lista.map(({ o, n }) => <li key={o.id}><span className="mini"><Portada obra={o} numero={n[0]} /></span><span className="crecido"><b>{o.titulo}</b><small>{o.tipo === 'unico' ? 'Tomo único' : rangos(n)}</small></span><span className="botones juntos">
        {o.tipo === 'serie' && n.length > 1 && <button className="plano" onClick={() => pon(o)}>Elegir</button>}
        <button className="borde" onClick={async () => { await cambiaTomos(o.id, n, { sitioId: sitio.id }); avisa(`${o.titulo}, en ${sitio.nombre}`) }}>{n.length > 1 ? 'Todos' : 'Meter'}</button></span></li>)}</ul>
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

export function EligeSitio({ d, obra, mios, numero, solo: uno = false, cierra }: { d: Datos; obra: Obra; mios: number[]; numero?: number; /** de entrada, solo ese número */ solo?: boolean; cierra: () => void }) {
  const [solo, ponSolo] = useState(uno), [crea, ponCrea] = useState(false)
  const cuales = solo && numero ? [numero] : mios
  const guarda = async (sitioId?: string) => { await cambiaTomos(obra.id, cuales, { sitioId }); avisa(sitioId ? `${obra.titulo}, en ${(await db.sitios.get(sitioId))?.nombre}` : `${obra.titulo}, sin sitio`); cierra() }
  if (crea) return <EditaSitio d={d} cierra={() => ponCrea(false)} alCrear={guarda} />
  return (
    <Hoja titulo="¿Dónde lo guardas?" cierra={cierra}>
      <p>{obra.titulo}{obra.tipo === 'serie' && cuales.length ? ` ${rangos(cuales)}` : ''}</p>
      {numero && mios.length > 1 && <div className="segmento"><button aria-pressed={!solo} onClick={() => ponSolo(false)}>Todos los que tengo</button><button aria-pressed={solo} onClick={() => ponSolo(true)}>Solo el {numero}</button></div>}
      <div className="tipos">{d.sitios.map(s => <button key={s.id} onClick={() => guarda(s.id)}><Mueble sitio={s} piezas={piezasDe(d, s.id)} min={2} max={2} />{s.nombre}</button>)}</div>
      <button className="borde" onClick={() => ponCrea(true)}>Crear otra caja o estantería</button>
      <button className="enlace" onClick={() => guarda(undefined)}>Dejarlo sin sitio</button>
    </Hoja>
  )
}
