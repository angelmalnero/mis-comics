import { useEffect, useRef, useState } from 'react'
import { cambiaTomos, db, nuevoId } from '../lib/db'
import { busca as encuentra } from '../lib/busca'
import { dondeEsta, faltan, tengo } from '../lib/faltan'
import { COLORES, colorDe, encoge } from '../lib/imagen'
import { buscaIsbn, isbnValido, limpiaIsbn } from '../lib/libros'
import { adivina, describe, laMisma, mismoTitulo } from '../lib/formatos'
import { leePrecio, leeRangos } from '../lib/texto'
import { DEMO, type Datos, type Formato, type Obra } from '../lib/tipos'
import { avisa, celebra } from '../piezas/Aviso'
import { Cabeza, Hoja, Icono, Portada, ir } from '../piezas/base'
import { Numeros } from '../piezas/Numeros'
import { Edicion } from '../piezas/Edicion'
import { EditaSitio } from './Almacen'
import { Foto, Tipo } from './Ficha'

const VACIO = { titulo: '', tipo: 'serie' as Obra['tipo'], total: '', abierta: true, tengo: '', precio: '', autores: '', editorial: '', portada: undefined as string | undefined, sitioId: '', isbn: '', formato: undefined as Formato | undefined, edicion: undefined as string | undefined, /** la que se elige a mano si hay varias con ese título */ destino: '' }

export function Anadir({ d }: { d: Datos }) {
  const [v, pon] = useState(VACIO), [mal, ponMal] = useState(''), [aviso, ponAviso] = useState(''), [escanea, ponEscanea] = useState(false), [busca, ponBusca] = useState(false), [crea, ponCrea] = useState(false), [mas, ponMas] = useState(false)
  const iguales = mismoTitulo(d.obras, v.titulo), igual = v.destino === '+' ? undefined : iguales.find(o => o.id === v.destino) ?? laMisma(iguales, v)
  const unico = v.tipo === 'unico', sigue = !!v.titulo.trim()
  // Mientras se escribe el título, las que ya están: lo normal es añadir un número a una serie
  const parecidas = igual || v.destino || v.titulo.trim().length < 2 ? [] : encuentra(d, v.titulo, 3).filter(h => !iguales.includes(h.obra))
  const malMas = (t: string) => { ponMas(true); ponMal(t) }

  const conIsbn = async (crudo: string) => {
    const isbn = limpiaIsbn(crudo)
    ponEscanea(false); ponMal('')
    if (!isbnValido(isbn)) return ponMal('Ese código no es un ISBN completo. Son 13 cifras y empieza por 978 o 979.')
    pon(x => ({ ...x, isbn }))
    const ya = d.tomos.find(t => t.isbn === isbn && t.loTengo), obra = ya && d.obras.find(o => o.id === ya.obraId)
    if (ya && obra) return ponAviso(`Repetido: ya tienes ${obra.titulo}${obra.tipo === 'serie' ? ` ${ya.numero}` : ''}.`)
    ponBusca(true); ponAviso('Buscando…')
    const h = await buscaIsbn(isbn)
    let portada: string | undefined
    if (h?.portada) try { portada = await encoge(await (await fetch(h.portada)).blob()) } catch { /* sin portada, se puede poner a mano */ }
    ponBusca(false)
    if (!h) return ponAviso('No lo encuentro en las bases abiertas. Escríbelo tú y guardo el código para la próxima.')
    const ed = adivina(h.titulo), conocida = laMisma(mismoTitulo(d.obras, h.titulo), ed)
    pon(x => ({ ...x, titulo: h.titulo, autores: h.autores, editorial: h.editorial, portada, ...ed, destino: '', tipo: conocida?.tipo ?? (h.numero ? 'serie' : 'unico'), tengo: h.numero ? String(h.numero) : x.tengo }))
    if (conocida && h.numero) {
      const f = faltan(conocida, d.tomos)
      ponAviso(f.includes(h.numero) ? `Es uno de los que te faltan. Después te quedarán ${f.length - 1}.` : 'Encontrado. Repasa los datos y guarda.')
    } else ponAviso('Encontrado. Repasa los datos y guarda.')
  }

  const guarda = async () => {
    const n = unico ? [1] : leeRangos(v.tengo), total = unico ? 1 : v.total.trim() ? +v.total : null, precio = v.precio.trim() ? leePrecio(v.precio) : undefined
    if (!v.titulo.trim()) return ponMal('Ponle el título.')
    if (!n) return ponMal('Escribe los tomos así: 1-6, 8')
    if (total !== null && (!Number.isInteger(total) || total < 1 || total > 999)) return malMas('El total de tomos tiene que ser un número entre 1 y 999.')
    if (total !== null && n.some(x => x > total)) return malMas(`Dices que son ${total} tomos, pero has puesto el ${Math.max(...n)}.`)
    if (precio === null) return malMas('Escribe el precio así: 3,30')
    if (igual && !n.length) return ponMal(`Ya tienes ${igual.titulo} apuntada. Di qué tomos añades.`)
    const id = igual?.id ?? nuevoId()
    if (!igual) await db.obras.add({ id, titulo: v.titulo.trim(), formato: v.formato, edicion: v.edicion?.trim() || undefined, tipo: v.tipo, estado: !unico && v.abierta ? 'abierta' : 'cerrada', total, autores: v.autores.trim(), editorial: v.editorial.trim(), precio, portada: v.portada, color: v.portada ? await colorDe(v.portada) : COLORES[d.obras.length % COLORES.length], creado: Date.now(), tocado: Date.now() })
    // Si no se sabía su edición, ahora sí
    else if ((v.formato && !igual.formato) || (v.edicion && !igual.edicion)) await db.obras.update(id, { formato: igual.formato ?? v.formato, edicion: igual.edicion ?? (v.edicion?.trim() || undefined) })
    if (n.length) {
      const sitioId = v.sitioId || (igual && dondeEsta(igual, d).find(g => g.sitio)?.sitio?.id) || undefined
      await cambiaTomos(id, n, { loTengo: true, sitioId })
      if (n.length === 1) await cambiaTomos(id, n, { ...(v.isbn ? { isbn: v.isbn } : {}), ...(igual && v.portada ? { portada: v.portada } : {}) })
    }
    navigator.storage?.persist?.()
    const quedaban = igual ? faltan(igual, d.tomos) : []
    if (quedaban.length && quedaban.every(x => n.includes(x))) { celebra(); avisa(`¡${igual!.titulo}, completa!`, undefined, true) } else avisa(igual ? 'Apuntado' : `${v.titulo.trim()}, en tu colección`)
    ir(`obra/${id}${n.length ? '/' + n.at(-1) : ''}`)
  }

  return (
    <main>
      <Cabeza titulo="Añadir cómic" />
      <form className="ancho formulario anadir" onSubmit={e => { e.preventDefault(); guarda() }}>
        {DEMO ? <p className="nota2">El escáner funciona en la app instalada.</p> : <div className="tarjeta codigo">
          <button type="button" className="escanear" onClick={() => ponEscanea(true)}><Icono que="codigo" /><span><strong>Escanear código</strong><span>El de barras de la contraportada</span></span></button>
          <div className="isbn"><label>O escribe el ISBN<input inputMode="numeric" value={v.isbn} onChange={e => pon({ ...v, isbn: e.target.value })} /></label><button type="button" className="borde" disabled={!v.isbn || busca} onClick={() => conIsbn(v.isbn)}>Buscar</button></div>
        </div>}
        {aviso && <p className={'nota2' + (busca ? ' buscando' : '')} role="status">{aviso}</p>}
        <label>Título<input value={v.titulo} onChange={e => pon({ ...v, titulo: e.target.value, destino: '' })} placeholder="Absolute Martian Manhunter" autoComplete="off" /></label>
        {!!parecidas.length && <div className="parecidas"><p>¿Es una de estas?</p>{parecidas.map(({ obra: o }) => <button type="button" key={o.id} onClick={() => pon({ ...v, titulo: o.titulo, formato: o.formato, edicion: o.edicion, tipo: o.tipo, destino: o.id })}><span className="mini"><Portada obra={o} /></span><span className="crecido"><b>{o.titulo}</b>{describe(o) && <small>{describe(o)}</small>}</span><Icono que="sigue" /></button>)}</div>}
        {sigue && <div className="resto">
          <Edicion valor={v} pon={x => pon(y => ({ ...y, ...x, destino: '' }))} />
          {!!iguales.length && <label>Ya tienes ese título. ¿Dónde lo apunto?<select value={igual?.id ?? '+'} onChange={e => pon({ ...v, destino: e.target.value })}>{iguales.map(o => <option key={o.id} value={o.id}>En {o.titulo}{describe(o) ? ` (${describe(o).toLowerCase()})` : ''}</option>)}<option value="+">Es otra edición, aparte</option></select></label>}
          {igual ? <p className="nota2">Ya la tienes. Los tomos que pongas se añaden a ella.</p> : <Tipo valor={v.tipo} pon={tipo => pon({ ...v, tipo })} />}
          {!unico && <Numeros key={igual?.id ?? ''} titulo="¿Qué tomos tienes?" valor={v.tengo} pon={tengo => pon(x => ({ ...x, tengo }))} total={igual ? igual.estado === 'cerrada' ? igual.total : null : +v.total || null} ya={igual ? tengo(igual, d.tomos) : []} />}
          <label>¿Dónde lo guardas?<select value={v.sitioId} onChange={e => (e.target.value === '+' ? ponCrea(true) : pon({ ...v, sitioId: e.target.value }))}><option value="">{igual ? 'Con los demás' : 'Todavía no lo sé'}</option>{d.sitios.map(s => <option key={s.id} value={s.id}>{s.nombre}{s.donde && `, ${s.donde}`}</option>)}<option value="+">Crear una caja o estantería…</option></select></label>
          <button type="button" className="desplega" aria-expanded={mas} onClick={() => ponMas(!mas)}><span>Más datos<small>{igual ? 'Portada' : unico ? 'Portada, precio, autores' : 'Portada, cuántos son, precio, autores'}</small></span><Icono que="sigue" /></button>
          {mas && <div className="resto">
            {!igual && !unico && <div className="dos"><label>Tomos en total<input inputMode="numeric" placeholder="No lo sé" value={v.total} onChange={e => pon({ ...v, total: e.target.value })} /></label><label>¿Sigue saliendo?<select value={v.abierta ? 's' : 'n'} onChange={e => pon({ ...v, abierta: e.target.value === 's' })}><option value="s">Sí</option><option value="n">No, está acabada</option></select></label></div>}
            {!igual && <><label>{unico ? 'Precio' : 'Lo que cuesta un tomo'}<input inputMode="decimal" placeholder="3,30" value={v.precio} onChange={e => pon({ ...v, precio: e.target.value })} /></label>
              <div className="dos"><label>Autores<input value={v.autores} onChange={e => pon({ ...v, autores: e.target.value })} /></label><label>Editorial<input value={v.editorial} onChange={e => pon({ ...v, editorial: e.target.value })} placeholder="Panini" /></label></div></>}
            <Foto texto={v.portada ? 'Cambiar portada' : 'Foto de la portada'} alElegir={portada => pon(x => ({ ...x, portada }))} />
          </div>}
          {v.portada && <img className="previa" src={v.portada} alt="Portada elegida" />}
          {mal && <p className="mal" role="alert">{mal}</p>}
          <button className="boton grande">Guardar en mi colección</button>
        </div>}
        {!sigue && mal && <p className="mal" role="alert">{mal}</p>}
      </form>
      {escanea && <Escaner alLeer={conIsbn} cierra={() => ponEscanea(false)} />}
      {crea && <EditaSitio d={d} cierra={() => ponCrea(false)} alCrear={sitioId => pon(x => ({ ...x, sitioId }))} />}
    </main>
  )
}

function Escaner({ alLeer, cierra }: { alLeer: (s: string) => void; cierra: () => void }) {
  const v = useRef<HTMLVideoElement>(null), [mal, pon] = useState('')
  useEffect(() => {
    let para: (() => void) | undefined, fuera = false
    ;(async () => {
      try {
        const [{ BrowserMultiFormatOneDReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')])
        if (fuera) return
        const c = await new BrowserMultiFormatOneDReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]]])).decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 } } }, v.current!, r => {
          const t = r?.getText()
          if (t && isbnValido(t) && !fuera) { fuera = true; c.stop(); alLeer(t) }
        })
        para = () => c.stop()
        if (fuera) c.stop()
      } catch { pon('No puedo usar la cámara. Dale permiso en los ajustes del móvil, o cierra y escribe el ISBN.') }
    })()
    return () => { fuera = true; para?.() }
  }, [])
  return <Hoja titulo="Escanear código" cierra={cierra}>{mal ? <p className="mal" role="alert">{mal}</p> : <><div className="camara"><video ref={v} muted playsInline /><i /></div><p>Pon el código de barras de la contraportada dentro del marco.</p></>}</Hoja>
}
