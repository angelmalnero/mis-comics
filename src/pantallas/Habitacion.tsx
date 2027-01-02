import { useState, type CSSProperties, type ReactNode } from 'react'
import { decora } from '../lib/db'
import { tengo } from '../lib/faltan'
import { porDonde } from '../lib/muebles'
import { PAREDES, type Pared } from '../lib/pared'
import { ALFOMBRAS, COSAS, PAPELES, SUELOS, TECHOS, claveSala, conCosa, huecos, mueve, ordena, salaDe } from '../lib/salas'
import type { Datos, Sala } from '../lib/tipos'
import { Cabeza, Hoja, Icono, Portada, atras, calma } from '../piezas/base'
import { EditaSitio } from './Almacen'
import { Cuarto, paredDe, papel, piso } from '../piezas/Cuarto'
import { arte } from '../piezas/Mueble'

const PARTES = { pared: 'Color', papel: 'Papel', suelo: 'Suelo', alfombra: 'Alfombra', techo: 'Techo' } as const
type Parte = keyof typeof PARTES

/** La muestra elegida sale a la vista aunque esté al final de la fila. */
const aLaVista = (e: HTMLElement | null) => { const b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b) e.scrollLeft = b.offsetLeft - e.offsetLeft - (e.clientWidth - b.offsetWidth) / 2 }

/** Decorar una habitación entera. Todo se guarda al tocarlo. */
export function Habitacion({ d, donde }: { d: Datos; donde: string }) {
  const [parte, ponParte] = useState<Parte>('pared'), [hueco, ponHueco] = useState<{ tras: string; en: 'pared' | 'suelo'; hay?: string }>(), [cuadro, ponCuadro] = useState(false), [nuevo, ponNuevo] = useState(false)
  const g = porDonde(d.sitios).find(x => claveSala(x.donde) === claveSala(donde))
  if (!g) return <main><Cabeza titulo="En esta habitación no hay muebles" vuelve="" /></main>
  const sala = salaDe(d, donde), l = ordena(g.sitios, sala?.orden), h = huecos(l, sala?.rincones)
  const guarda = (c: Partial<Sala>) => decora(g.donde, c), cierra = () => { ponHueco(undefined); ponCuadro(false) }
  const pon = async (que?: string, obra?: string) => {
    const i = h.findIndex(r => r.tras === hueco!.tras)
    cierra(); await guarda({ rincones: conCosa(h, hueco!.tras, hueco!.en, que, obra) })
    // Lo que se acaba de poner queda a la vista
    if (que) setTimeout(() => document.querySelectorAll('.habitacion .rincon')[i]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calma() ? 'auto' : 'smooth' }), 250)
  }
  const Muestra = ({ k, nombre, hay, estilo, children }: { k?: string; nombre: string; hay: boolean; estilo?: CSSProperties; children?: ReactNode }) => <button aria-pressed={hay} onClick={() => guarda({ [parte]: k })}><span className={parte === 'pared' ? 'bola' : ''} style={estilo}>{children}</span>{nombre}</button>
  const ninguna = (nombre: string) => <Muestra key="no" nombre={nombre} hay={!sala?.[parte]}><Icono que="cruz" /></Muestra>
  return (
    <main className="habitacion">
      <Cabeza titulo={g.donde || 'Tu habitación'} vuelve="" accion={<button className="boton" onClick={() => atras('')}>Ya está</button>}><p>Toca un + para poner algo, o un mueble para decorarlo por dentro.</p></Cabeza>
      <section className="sala"><Cuarto d={d} donde={g.donde} sitios={g.sitios} alPoner={(tras, en, hay) => ponHueco({ tras, en, hay })} alMover={(id, paso) => guarda({ orden: mueve(l.map(s => s.id), id, paso) })}>
        <button className="sitio otro" onClick={() => ponNuevo(true)}><span><Icono que="mas" /><span>Poner otro mueble</span></span></button>
      </Cuarto></section>
      <section className="brocha" aria-label="Pared, suelo y techo"><div className="ancho">
        <div className="segmento">{(Object.keys(PARTES) as Parte[]).map(k => <button key={k} aria-pressed={parte === k} onClick={() => ponParte(k)}>{PARTES[k]}</button>)}</div>
        <div className="muestras" key={parte} ref={aLaVista}>
          {parte === 'pared' && (Object.keys(PAREDES) as Pared[]).map(k => <Muestra key={k} k={k} nombre={PAREDES[k].nombre} hay={paredDe(sala) === PAREDES[k]} estilo={{ background: PAREDES[k].color }} />)}
          {parte === 'papel' && Object.entries(PAPELES).map(([k, n]) => <Muestra key={k} k={k} nombre={n} hay={papel(k) === papel(sala?.papel)} estilo={{ background: `${paredDe(sala).color} url("${papel(k)}") 0 0 / 150px`, backgroundBlendMode: 'multiply' }} />)}
          {parte === 'suelo' && Object.entries(SUELOS).map(([k, n]) => <Muestra key={k} k={k} nombre={n} hay={piso(k) === piso(sala?.suelo)} estilo={{ background: `url("${piso(k)}") 0 100% / auto 110%` }} />)}
          {parte === 'alfombra' && [ninguna('Sin alfombra'), ...Object.entries(ALFOMBRAS).map(([k, n]) => <Muestra key={k} k={k} nombre={n} hay={sala?.alfombra === k} estilo={{ background: `url("${arte('s-alfombra-' + k)}") 50% 50% / 190% auto no-repeat` }} />)]}
          {parte === 'techo' && [ninguna('Nada'), ...Object.entries(TECHOS).map(([k, t]) => <Muestra key={k} k={k} nombre={t.nombre} hay={sala?.techo === k} estilo={{ background: `${paredDe(sala).color} url("${arte('s-' + k)}") 50% 0 / 150% auto no-repeat` }} />)]}
        </div>
      </div></section>
      {nuevo && <EditaSitio d={d} donde={g.donde} cierra={() => ponNuevo(false)} />}
      {hueco && !cuadro && <Hoja titulo={hueco.en === 'pared' ? 'En la pared' : 'En el suelo'} cierra={cierra}>
        <div className="tipos adornos cosas">{Object.entries(COSAS).filter(([, c]) => c.en === hueco.en).map(([k, c]) => <button key={k} aria-pressed={hueco.hay === k} onClick={() => (k === 'cuadro' ? ponCuadro(true) : pon(k))}><img src={arte('s-' + k)} alt="" />{c.nombre}</button>)}</div>
        {hueco.hay && <button className="borde" onClick={() => pon()}>Quitar</button>}
      </Hoja>}
      {hueco && cuadro && <Hoja titulo="¿Qué portada enmarcas?" cierra={cierra}>
        {!d.obras.length && <p>Cuando tengas algún cómic podrás enmarcar su portada.</p>}
        <div className="tipos pegatinas">{[...d.obras].sort((a, b) => +!!tengo(b, d.tomos).length - +!!tengo(a, d.tomos).length).map(o => <button key={o.id} aria-pressed={h.find(r => r.tras === hueco.tras)?.obra === o.id} onClick={() => pon('cuadro', o.id)}><Portada obra={o} src={o.portada ?? d.tomos.find(t => t.obraId === o.id && t.portada)?.portada} />{o.titulo}</button>)}</div>
      </Hoja>}
    </main>
  )
}
