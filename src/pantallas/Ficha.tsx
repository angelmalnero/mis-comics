import { useMemo, useState } from 'react'
import { borraObra, cambiaTomos, db } from '../lib/db'
import { cuantos, dondeEsta, estadoDe, faltan, sigueSaliendo, siguiente, tengo, vistaLomos } from '../lib/faltan'
import { describe } from '../lib/formatos'
import { trasPortada } from '../lib/encuadre'
import { colorDe, encoge } from '../lib/imagen'
import { sinPortada } from '../lib/libros'
import { euros, leePrecio, leeRangos, rangos } from '../lib/texto'
import { DEMO, type Datos, type Obra, type Tomo } from '../lib/tipos'
import { avisa, celebra } from '../piezas/Aviso'
import { Cabeza, Hoja, Icono, atras, useViva } from '../piezas/base'
import { Carrusel } from '../piezas/Carrusel'
import { Edicion } from '../piezas/Edicion'
import { Encuadrar } from '../piezas/Encuadrar'
import { Frentes } from '../piezas/Frentes'
import { Lomos } from '../piezas/Lomos'
import { Numeros } from '../piezas/Numeros'
import { EligeSitio } from './Almacen'
import { BuscaPortadas } from './BuscaPortadas'
import { Reparto } from './Reparto'

export function Ficha({ d, id, n }: { d: Datos; id: string; n?: number }) {
  const obra = d.obras.find(o => o.id === id)
  if (!obra) return <main><Cabeza titulo="Este cómic ya no está" vuelve="lista" /></main>
  return <Dentro key={obra.id} d={d} obra={obra} n={n} />
}

function Dentro({ d, obra, n }: { d: Datos; obra: Obra; n?: number }) {
  // Si la serie sigue, después del último hay siempre un hueco para el siguiente
  const conocidos = cuantos(obra, d.tomos), sig = siguiente(obra, d.tomos), total = Math.max(conocidos, sig ?? 0)
  const tomos = useMemo(() => new Map(d.tomos.filter(t => t.obraId === obra.id).map(t => [t.numero, t])), [d.tomos, obra.id])
  const mios = tengo(obra, d.tomos), fal = faltan(obra, d.tomos)
  const [foco, ponFoco] = useState(() => Math.min(total, n || mios.at(-1) || 1))
  const [nuevo, ponNuevo] = useState<number>()
  const [hoja, ponHoja] = useState<'tomo' | 'editar' | 'sitio' | 'todos' | 'varios' | null>(null)
  const [busca, ponBusca] = useState(false)
  const [encuadra, ponEncuadra] = useState(false)
  const [fotos, ponFotos] = useState<File[]>()
  const f = Math.min(foco, total), t = tomos.get(f), si = !!t?.loTengo, unico = obra.tipo === 'unico'
  const imagen = obra.panorama ?? obra.portada, vista = imagen ? vistaLomos(obra) : 'portadas'
  const sitio = d.sitios.find(s => s.id === t?.sitioId), grupos = dondeEsta(obra, d)
  // Lo normal es que el tomo nuevo vaya con los demás
  const habitual = [...grupos].filter(g => g.sitio).sort((a, b) => b.numeros.length - a.numeros.length)[0]?.sitio

  const viva = useViva('obra:' + obra.id)

  const completa = (faltaban: number[]) => { if (fal.length && fal.every(x => faltaban.includes(x))) { celebra(); avisa(`¡${obra.titulo}, completa!`, undefined, true); return true } return false }
  const marca = async () => {
    const antes = { loTengo: !!t?.loTengo, sitioId: t?.sitioId }
    await cambiaTomos(obra.id, [f], si ? { loTengo: false, sitioId: undefined } : { loTengo: true, sitioId: habitual?.id })
    ponNuevo(si ? undefined : f)
    if (si) avisa(unico ? 'Quitado' : `Tomo ${f}, quitado`, () => cambiaTomos(obra.id, [f], antes))
    else if (!completa([f])) avisa(habitual ? `Apuntado, en ${habitual.nombre}` : 'Apuntado')
  }
  return (
    <main>
      <section className="escena" style={{ background: obra.color, ...viva }}>
        <div className="ancho fila">
          <button className="volver" aria-label="Volver" onClick={() => atras()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
          <div className="etitulo"><h1>{obra.titulo}</h1><p>{[obra.autores, obra.editorial].filter(Boolean).join(', ')}</p>{describe(obra) && <p><b>{describe(obra)}</b></p>}</div>
          <button className="plano" onClick={() => ponHoja('editar')}><Icono que="lapiz" />Editar</button>
        </div>
        <Carrusel obra={obra} total={total} tomos={tomos} foco={f} siguiente={sig} alFoco={x => { ponFoco(x); ponNuevo(undefined) }} nuevo={nuevo} />
        <div className="ancho acciones">
          <div key={f} className="cualtomo"><h2>{unico ? 'Tomo único' : `Tomo ${f}`}</h2><p>{si ? (sitio ? `En ${sitio.nombre}` : 'Lo tienes, sin sitio') : f === sig ? 'El siguiente, cuando lo consigas' : 'Te falta'}</p></div>
          <div className="botones">
            {si && <button className="borde" onClick={() => ponHoja('tomo')}>Detalles</button>}
            <button className={si ? 'borde' : 'boton'} onClick={marca}>{si ? 'Quitar' : <><Icono que="bien" />Ya lo tengo</>}</button>
          </div>
        </div>
      </section>
      {!unico && (
        <section className="tramo">
          <div className="ancho fila sep"><h2>{obra.total === null ? `Tienes ${mios.length}` : `${mios.length} de ${obra.total}`}</h2><p>{sig ? `${obra.estado === 'abierta' ? 'Sigue saliendo' : 'No sé cuántos tomos son'}. El siguiente es el ${sig}.` : obra.total === null ? 'No sé cuántos tomos son. Ponlo en Editar.' : fal.length ? `Te ${fal.length === 1 ? 'falta el' : 'faltan'} ${rangos(fal)}.` : estadoDe(obra, d.tomos).texto + '.'}</p>{!!obra.total && <i className={'avance' + (mios.length >= obra.total ? ' lleno' : '')} aria-hidden="true"><i style={{ width: `${Math.min(100, (mios.length / obra.total) * 100)}%` }} /></i>}</div>
          {encuadra ? <Encuadrar obra={obra} total={conocidos} tomos={tomos} cierra={() => ponEncuadra(false)} /> : <>
          <div className="ancho sinbalda">{vista === 'dibujo'
            ? <Lomos obra={obra} total={conocidos} tomos={tomos} foco={f} alTocar={x => { ponFoco(x); ponNuevo(undefined) }} nuevo={nuevo} />
            : <Frentes obra={obra} numeros={Array.from({ length: total }, (_, i) => i + 1)} tomos={tomos} foco={f} siguiente={sig} alTocar={x => { ponFoco(x); ponNuevo(undefined) }} nuevo={nuevo} />}</div>
          <div className="ancho botones bajolomos">
            {sigueSaliendo(obra) && <button className="ficha1" onClick={() => ponHoja('varios')}><Icono que="mas" />Añadir números</button>}
            {fal.length > 1 && <button className="ficha1" onClick={() => ponHoja('todos')}><Icono que="bien" />Los tengo todos</button>}
            <label className="ficha1 foto"><Icono que="foto" />Poner varias portadas<input type="file" accept="image/*" multiple onChange={e => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) ponFotos(l) }} /></label>
            {!DEMO && obra.formato !== 'grapa' && !!sinPortada(obra, d.tomos).length && <button className="ficha1" onClick={() => ponBusca(true)}><Icono que="codigo" />Buscar portadas por ISBN</button>}
            {imagen && <button className="ficha1" onClick={() => db.obras.update(obra.id, { lomos: vista === 'dibujo' ? 'portadas' : 'dibujo' })}>{vista === 'dibujo' ? 'Ver cada portada' : 'Ver los lomos'}</button>}
            {vista === 'dibujo' && <button className="ficha1" onClick={() => ponEncuadra(true)}>Encuadrar el dibujo</button>}
          </div></>}
        </section>
      )}
      <section className="ancho tramo">
        <div className="fila sep"><h2>Dónde está</h2>{!!mios.length && <button className="borde" onClick={() => ponHoja('sitio')}>{grupos.some(g => g.sitio) ? 'Cambiar de sitio' : 'Guardar en un sitio'}</button>}</div>
        {mios.length ? (
          <ul className="lista tarjeta">{grupos.map(g => (
            <li key={g.sitio?.id ?? 'sin'}>{g.sitio ? <a href={`#/sitio/${g.sitio.id}`}><b>{g.sitio.nombre}</b>{g.sitio.donde && `, ${g.sitio.donde}`}</a> : <b>Sin sitio apuntado</b>}<span>{unico ? '' : (g.numeros.length === 1 ? 'Tomo ' : 'Tomos ') + rangos(g.numeros)}</span></li>
          ))}</ul>
        ) : <p>Cuando tengas algún tomo podrás apuntar dónde lo guardas.</p>}
      </section>
      {busca && <BuscaPortadas obra={obra} tomos={d.tomos} cierra={() => ponBusca(false)} />}
      {fotos && <Reparto obra={obra} total={conocidos} tomos={tomos} fotos={fotos} cierra={() => ponFotos(undefined)} />}
      {hoja === 'tomo' && t && <DetalleTomo obra={obra} tomo={t} cierra={() => ponHoja(null)} />}
      {hoja === 'editar' && <Editar obra={obra} mios={mios} cierra={() => ponHoja(null)} />}
      {hoja === 'sitio' && <EligeSitio d={d} obra={obra} mios={mios} numero={unico ? undefined : si ? f : undefined} cierra={() => ponHoja(null)} />}
      {hoja === 'varios' && <Varios obra={obra} mios={mios} sitioId={habitual?.id} cierra={() => ponHoja(null)} alPoner={x => { ponFoco(x); ponNuevo(undefined) }} />}
      {hoja === 'todos' && <Hoja titulo={`¿Tienes los ${total}?`} cierra={() => ponHoja(null)}><p>Marcaré como tuyos los que faltan: {rangos(fal)}.</p><button className="boton" onClick={async () => { await cambiaTomos(obra.id, fal, { loTengo: true, sitioId: habitual?.id }); ponHoja(null); completa(fal) }}>Sí, los tengo todos</button></Hoja>}
    </main>
  )
}

/** Para llenar una serie de golpe, aunque no se sepa cuántos números tendrá. */
function Varios({ obra, mios, sitioId, cierra, alPoner }: { obra: Obra; mios: number[]; sitioId?: string; cierra: () => void; alPoner: (n: number) => void }) {
  const [v, pon] = useState(''), [mal, ponMal] = useState('')
  const guarda = async () => {
    const l = leeRangos(v)
    if (!l?.length || l.at(-1)! > 999) return ponMal('Escribe los números así: 1-6, 8')
    // Los que ya tenías se quedan como están, también su sitio
    const faltaban = l.filter(n => !mios.includes(n))
    if (!faltaban.length) return ponMal('Esos ya los tienes todos.')
    await cambiaTomos(obra.id, faltaban, { loTengo: true, sitioId })
    alPoner(l.at(-1)!); avisa(faltaban.length === 1 ? 'Un tomo más' : `${faltaban.length} tomos más`, () => cambiaTomos(obra.id, faltaban, { loTengo: false, sitioId: undefined })); cierra()
  }
  return (
    <Hoja titulo="Añadir números" cierra={cierra}>
      <form onSubmit={e => { e.preventDefault(); guarda() }}>
        <Numeros titulo="¿Cuáles tienes?" valor={v} pon={x => { pon(x); ponMal('') }} ya={mios} />
        <p className="dato">{mios.length ? `Ya tienes apuntados ${rangos(mios)}.` : 'Todavía no tienes ninguno apuntado.'} No hace falta saber cuántos serán.</p>
        {mal && <p className="mal" role="alert">{mal}</p>}
        <button className="boton">Añadir</button>
      </form>
    </Hoja>
  )
}

function DetalleTomo({ obra, tomo, cierra }: { obra: Obra; tomo: Tomo; cierra: () => void }) {
  const [v, pon] = useState({ comentario: '', comprado: '', isbn: '', ...tomo }), [precio, ponPrecio] = useState(tomo.precio ? euros(tomo.precio) : ''), [mal, ponMal] = useState('')
  const guarda = async () => {
    const p = precio.trim() ? leePrecio(precio) : undefined
    if (p === null) return ponMal('Escribe el precio así: 3,30')
    await cambiaTomos(obra.id, [tomo.numero], { ...v, precio: p, isbn: v.isbn || undefined, comprado: v.comprado || undefined, comentario: v.comentario || undefined })
    avisa('Guardado'); cierra()
  }
  return (
    <Hoja titulo={obra.tipo === 'unico' ? obra.titulo : `${obra.titulo} ${tomo.numero}`} cierra={cierra}>
      <label className="marca interruptor"><span>Leído</span><input type="checkbox" checked={!!v.leido} onChange={e => pon({ ...v, leido: e.target.checked })} /></label>
      <fieldset><legend>Tu nota</legend><div className="nota">{[1, 2, 3, 4, 5].map(i => <button type="button" key={i} aria-label={`${i} de 5`} aria-pressed={(v.nota ?? 0) >= i} onClick={() => pon({ ...v, nota: v.nota === i ? undefined : i })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700-6-3.400-6 3.400 1.400-6.700-5-4.600 6.700-.8z" /></svg></button>)}</div></fieldset>
      <label>Comentario<textarea rows={3} value={v.comentario} onChange={e => pon({ ...v, comentario: e.target.value })} /></label>
      <div className="dos"><label>Comprado el<input type="date" value={v.comprado} onChange={e => pon({ ...v, comprado: e.target.value })} /></label><label>Precio<input inputMode="decimal" value={precio} onChange={e => ponPrecio(e.target.value)} /></label></div>
      <label>ISBN<input inputMode="numeric" value={v.isbn} onChange={e => pon({ ...v, isbn: e.target.value.replace(/[^0-9Xx]/g, '') })} /></label>
      <Foto texto={v.portada ? 'Cambiar la portada de este tomo' : 'Poner portada a este tomo'} alElegir={src => pon({ ...v, portada: src })} />
      {v.portada && <img className="previa" src={v.portada} alt="Portada elegida" />}
      {mal && <p className="mal" role="alert">{mal}</p>}
      <button className="boton" onClick={guarda}>Guardar</button>
    </Hoja>
  )
}

export function Foto({ texto, alElegir }: { texto: string; alElegir: (src: string) => void }) {
  const [mal, pon] = useState('')
  return <>
    <label className="borde foto"><Icono que="foto" />{texto}<input type="file" accept="image/*" onChange={async e => { const a = e.target.files?.[0]; e.target.value = ''; if (!a) return; try { alElegir(await encoge(a)); pon('') } catch { pon('No se puede leer esa imagen. Prueba con otra.') } }} /></label>
    {mal && <p className="mal" role="alert">{mal}</p>}
  </>
}

function Editar({ obra, mios, cierra }: { obra: Obra; mios: number[]; cierra: () => void }) {
  const [v, pon] = useState(obra), [total, ponTotal] = useState(obra.total?.toString() ?? ''), [precio, ponPrecio] = useState(obra.precio ? euros(obra.precio) : ''), [mal, ponMal] = useState(''), [borra, ponBorra] = useState(false)
  const unico = v.tipo === 'unico'
  const guarda = async () => {
    const n = unico ? 1 : total.trim() ? +total : null, p = precio.trim() ? leePrecio(precio) : undefined, max = mios.at(-1) ?? 0
    if (!v.titulo.trim()) return ponMal('Le falta el título.')
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 999)) return ponMal('El total de tomos tiene que ser un número entre 1 y 999.')
    if (n !== null && n < max) return ponMal(`Tienes el tomo ${max}. Quítalo antes de poner un total de ${n}.`)
    if (p === null) return ponMal('Escribe el precio así: 3,30')
    await db.obras.update(obra.id, { titulo: v.titulo.trim(), autores: v.autores.trim(), editorial: v.editorial.trim(), formato: v.formato, edicion: v.edicion?.trim() || undefined, tipo: v.tipo, estado: v.estado, total: n, precio: p, portada: v.portada, encuadre: trasPortada(obra, v.portada), color: v.color, tocado: Date.now() })
    avisa('Guardado'); cierra()
  }
  return (
    <Hoja titulo="Editar" cierra={cierra}>
      <label>Título<input value={v.titulo} onChange={e => pon({ ...v, titulo: e.target.value })} /></label>
      <Edicion valor={v} pon={x => pon({ ...v, ...x })} />
      <Tipo valor={v.tipo} pon={tipo => pon({ ...v, tipo })} />
      {!unico && <div className="dos"><label>Tomos en total<input inputMode="numeric" placeholder="No lo sé" value={total} onChange={e => ponTotal(e.target.value)} /></label><label>¿Sigue saliendo?<select value={v.estado} onChange={e => pon({ ...v, estado: e.target.value as Obra['estado'] })}><option value="abierta">Sí</option><option value="cerrada">No, está acabada</option></select></label></div>}
      <label>{unico ? 'Precio' : 'Lo que cuesta un tomo'}<input inputMode="decimal" placeholder="3,30" value={precio} onChange={e => ponPrecio(e.target.value)} /></label>
      <div className="dos"><label>Autores<input value={v.autores} onChange={e => pon({ ...v, autores: e.target.value })} /></label><label>Editorial<input value={v.editorial} onChange={e => pon({ ...v, editorial: e.target.value })} /></label></div>
      <Foto texto={v.portada ? 'Cambiar portada' : 'Poner portada'} alElegir={async portada => pon({ ...v, portada, color: await colorDe(portada) })} />
      {v.portada && <img className="previa" src={v.portada} alt="Portada actual" />}
      {mal && <p className="mal" role="alert">{mal}</p>}
      <button className="boton" onClick={guarda}>Guardar</button>
      {borra ? <div className="confirma"><p>Se borra «{obra.titulo}» con sus {mios.length} tomos y notas. No se puede deshacer.</p><button className="borde" onClick={async () => { await borraObra(obra.id); location.hash = '#/lista' }}>Sí, borrar</button></div> : <button className="enlace" onClick={() => ponBorra(true)}>Borrar de mi colección</button>}
    </Hoja>
  )
}

export function Tipo({ valor, pon }: { valor: Obra['tipo']; pon: (t: Obra['tipo']) => void }) {
  return <fieldset><legend>¿Qué es?</legend><div className="segmento"><button type="button" aria-pressed={valor === 'serie'} onClick={() => pon('serie')}>Una serie</button><button type="button" aria-pressed={valor === 'unico'} onClick={() => pon('unico')}>Tomo único</button></div></fieldset>
}
