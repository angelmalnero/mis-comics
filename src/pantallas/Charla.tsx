import { useEffect, useRef, useState } from 'react'
import { SUGERENCIAS, responde, type Respuesta } from '../lib/preguntas'
import type { Datos } from '../lib/tipos'
import { Icono } from '../piezas/base'
import { Mascota } from '../piezas/Mascota'
import { Mueble } from '../piezas/Mueble'
import { piezasDe } from '../lib/muebles'
import { ListaPedido } from './Faltan'

type Turno = { p: string; r: Respuesta }
let guardados: Turno[] = []

export function Charla({ d }: { d: Datos }) {
  const [turnos, pon] = useState(guardados), [txt, ponTxt] = useState(''), fin = useRef<HTMLDivElement>(null)
  useEffect(() => { guardados = turnos; if (turnos.length) fin.current?.previousElementSibling?.previousElementSibling?.lastElementChild?.scrollIntoView({ block: 'nearest' }) }, [turnos])
  const pregunta = (p: string) => { if (!p.trim()) return; pon(t => [...t.slice(-19), { p: p.trim(), r: responde(p, d) }]); ponTxt('') }
  const u = turnos.at(-1)?.r, noSabe = !!u && !u.obra && !u.sitio && !u.pedido && /^No sé/.test(u.texto)
  const tomo = u?.obra && d.tomos.find(t => t.obraId === u.obra!.id && t.numero === u.numero)
  const ideas = [d.obras[0] && `¿Dónde está ${d.obras[0].titulo}?`, d.sitios[0] && `¿Qué hay en ${d.sitios[0].nombre}?`, ...SUGERENCIAS].filter(Boolean) as string[]
  return (
    <main className="charla">
      <div className="enlahabitacion cmascota"><Mascota gesto={noSabe ? 'duda' : u ? 'contento' : 'quieto'} saca={tomo?.portada ?? u?.obra?.portada} /></div>
      <div className="ancho">
        <div aria-live="polite">
          {!turnos.length && <div className="dice"><p>Soy Tomo. Pregúntame dónde está un cómic, qué te falta o qué pedir este mes.</p></div>}
          {turnos.map((t, i) => (
            <div key={i}>
              <p className="digo">{t.p}</p>
              <div className="dice"><p>{t.r.texto}</p>
                {t.r.sitio && d.sitios.some(s => s.id === t.r.sitio!.id) && <a className="dsitio" href={`#/sitio/${t.r.sitio.id}`}><Mueble sitio={t.r.sitio} piezas={piezasDe(d, t.r.sitio.id)} /><span>Abrir {t.r.sitio.nombre}</span></a>}
                {t.r.obra && !t.r.pedido && <a className="enlace" href={`#/obra/${t.r.obra.id}${t.r.numero ? '/' + t.r.numero : ''}`}>Ver {t.r.obra.titulo}</a>}
                {t.r.pedido && <ListaPedido d={d} p={t.r.pedido} />}
              </div>
            </div>
          ))}
        </div>
        <div className="ideas">{ideas.map(s => <button key={s} onClick={() => pregunta(s)}>{s}</button>)}</div>
        <div ref={fin} />
      </div>
      <form className="escribe" onSubmit={e => { e.preventDefault(); pregunta(txt) }}><div className="ancho"><input aria-label="Pregunta a Tomo" placeholder="¿Dónde está…?" value={txt} onChange={e => ponTxt(e.target.value)} enterKeyHint="send" /><button className="boton" aria-label="Preguntar"><Icono que="lupa" /></button></div></form>
    </main>
  )
}
