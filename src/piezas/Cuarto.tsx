import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { TIPOS_SITIO, altoDe, escala, piezasDe, tipoDe, type Pieza } from '../lib/muebles'
import { PAREDES, esPared, paredDeAntes } from '../lib/pared'
import { ALFOMBRAS, COSAS, PAPELES, SUELOS, TECHOS, huecos, ordena, reparte, salaDe } from '../lib/salas'
import type { Datos, Rincon, Sala, Sitio } from '../lib/tipos'
import { Icono, Portada, calma, useViva } from './base'
import { Mueble, arte, cm } from './Mueble'
import { Noche } from './Noche'

export const cuenta = (n: number) => (n === 0 ? 'Vacío' : n === 1 ? '1 cómic' : `${n} cómics`)
export const papel = (k?: string) => arte(k && k !== 'lisa' && k in PAPELES ? 'papel-' + k : 'pared')
export const piso = (k?: string) => arte(k && k !== 'roble' && k in SUELOS ? 'suelo-' + k : 'suelo')
export const paredDe = (s?: Sala) => PAREDES[esPared(s?.pared) ? s.pared : paredDeAntes()]

/** Color de pared, papel y suelo de una habitación, para que el CSS los pinte. */
export const ambiente = (s?: Sala) => { const p = paredDe(s), liso = papel(s?.papel) === arte('pared'); return { '--pared': p.color, '--letra': p.oscura ? '#fff6ee' : '#25121a', '--papel0': `url("${papel(s?.papel)}")`, '--talla': liso ? '512px' : 'calc(72 * var(--cm))', '--suelo0': `url("${piso(s?.suelo)}")` } as CSSProperties }

type EnHueco = (tras: string, en: 'pared' | 'suelo', hay?: string) => void
type Props = { d: Datos; donde: string; sitios: Sitio[]; /** solo al decorar: qué hacer al tocar un hueco y al mover un mueble */ alPoner?: EnHueco; alMover?: (id: string, paso: -1 | 1) => void; children?: ReactNode }

/** Una habitación entera: pared, suelo, techo, muebles y lo que hay entre ellos. Si no cabe, se pasa con el dedo o con las flechas. */
export function Cuarto({ d, donde, sitios, alPoner, alMover, children }: Props) {
  const sala = salaDe(d, donde), l = ordena(sitios, sala?.orden), h = huecos(l, sala?.rincones), techo = TECHOS[sala?.techo ?? '']
  // Lo más alto manda en la escala: la habitación cabe siempre entera, del techo al suelo
  const alto = Math.max(60, ...l.map(s => altoDe(s)), ...h.map(r => { const m = reparte(r); return Math.max(m?.suelo ? COSAS[r.suelo!].h : 0, m?.pared ? m.pared.y + COSAS[r.pared!].h : 0) })), altura = Math.ceil(alto + (techo ? techo.h : 5) + 16)
  return (
    <div className="pasillo" style={{ ...useViva('sala:' + donde), '--altura': altura } as CSSProperties}><Suelo clase={techo ? ' contecho' : ''} altura={altura} estilo={ambiente(sala)}>
      {techo && <i className={'techo' + (techo.luz ? ' alumbra' : '')} data-que={sala!.techo} style={{ height: cm(techo.h), backgroundImage: `url("${arte('s-' + sala!.techo)}")` }} />}
      {sala?.alfombra && sala.alfombra in ALFOMBRAS && <img className="alfombra" key={sala.alfombra} src={arte('s-alfombra-' + sala.alfombra)} alt="" draggable={false} />}
      <Hueco d={d} r={h[0]} alPoner={alPoner} />
      {l.map((s, i) => <Fragment key={s.id}><EnSala s={s} piezas={piezasDe(d, s.id)} mueve={alMover && { izq: i > 0, der: i < l.length - 1, va: p => alMover(s.id, p) }} /><Hueco d={d} r={h[i + 1]} alPoner={alPoner} /></Fragment>)}
      {children}
      <Noche />
    </Suelo></div>
  )
}

export function Suelo({ children, clase = '', estilo, altura = 125 }: { children: ReactNode; clase?: string; estilo?: CSSProperties; /** centímetros del techo al suelo */ altura?: number }) {
  const r = useRef<HTMLDivElement>(null), [hay, pon] = useState({ izq: false, der: false })
  useEffect(() => {
    const e = r.current!, mira = () => { const izq = e.scrollLeft > 8, der = e.scrollLeft + e.clientWidth < e.scrollWidth - 8; pon(v => (v.izq === izq && v.der === der ? v : { izq, der })) }
    const o = new ResizeObserver(mira); o.observe(e); o.observe(e.firstElementChild!)
    e.addEventListener('scroll', mira, { passive: true }); return () => { o.disconnect(); e.removeEventListener('scroll', mira) }
  }, [])
  useLayoutEffect(() => {
    const e = r.current!, ajusta = () => e.style.setProperty('--cm', escala(e.clientWidth, e.clientHeight, altura) + 'px'); ajusta()
    const o = new ResizeObserver(ajusta); o.observe(e); return () => o.disconnect()
  }, [altura])
  const pasa = (a: number) => r.current!.scrollBy({ left: a * r.current!.clientWidth * .7, behavior: calma() ? 'auto' : 'smooth' })
  return <><div className="suelos" ref={r} style={estilo}><div className={'cuarto' + clase}>{children}</div></div>
    {hay.izq && <button className="flecha izq" aria-label="Lo que hay a la izquierda" onClick={() => pasa(-1)}><Icono que="sigue" /></button>}
    {hay.der && <button className="flecha der" aria-label="Lo que hay a la derecha" onClick={() => pasa(1)}><Icono que="sigue" /></button>}
  </>
}

function EnSala({ s, piezas, mueve }: { s: Sitio; piezas: Pieza[]; mueve?: { izq: boolean; der: boolean; va: (p: -1 | 1) => void } }) {
  const r = useRef<HTMLDivElement>(null), viva = useViva('sitio:' + s.id), [recien] = useState(() => !s.ejemplo && Date.now() - s.creado < 2500)
  useEffect(() => { if (recien) r.current!.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calma() ? 'auto' : 'smooth' }) }, [])
  // Al volver de un mueble, la habitación sale por donde estaba
  useLayoutEffect(() => { if (viva) { const e = r.current!, p = e.closest('.suelos')!; p.scrollLeft = e.offsetLeft - (p.clientWidth - e.offsetWidth) / 2 } }, [])
  const caja = !!TIPOS_SITIO[tipoDe(s.tipo)].caja
  return (
    <div ref={r} className={'sitio ' + (caja ? 'decaja' : 'demueble') + (recien ? ' recien' : '')}>
      <a href={`#/sitio/${s.id}${mueve ? '/decorar' : ''}`} aria-label={mueve ? `Decorar ${s.nombre}` : undefined}><div className="crece" style={viva}><Mueble sitio={s} piezas={piezas} max={3} />{!mueve && <span className="placa"><strong>{s.nombre}</strong><span>{cuenta(piezas.length)}</span></span>}</div></a>
      {mueve && <span className="muda"><button disabled={!mueve.izq} aria-label={`${s.nombre}, a la izquierda`} onClick={() => mueve.va(-1)}><Icono que="sigue" /></button><button disabled={!mueve.der} aria-label={`${s.nombre}, a la derecha`} onClick={() => mueve.va(1)}><Icono que="sigue" /></button></span>}
    </div>
  )
}

/** Lo que hay entre dos muebles. Al decorar, un botón para la pared y otro para el suelo. */
function Hueco({ d, r, alPoner }: { d: Datos; r: Rincon; alPoner?: EnHueco }) {
  const m = reparte(r)
  if (!m && !alPoner) return null
  const w = Math.max(m?.w ?? 0, alPoner ? 27 : 0), dx = (w - (m?.w ?? 0)) / 2
  const boton = (en: 'pared' | 'suelo', x: number, y: number) => { const que = COSAS[r[en] ?? ''] ? r[en] : undefined; return <button className={'poner' + (que ? ' puesto' : '')} style={{ left: cm(x), bottom: `calc(${y} * var(--cm) + var(--frente))` }} aria-label={`${en === 'pared' ? 'En la pared' : 'En el suelo'}: ${que ? COSAS[que].nombre : 'vacío'}`} onClick={() => alPoner!(r.tras, en, que)}><Icono que={que ? 'lapiz' : 'mas'} /></button> }
  return (
    <div className={'rincon' + (m ? '' : ' libre')} aria-hidden={alPoner ? undefined : true} style={{ width: cm(w) }}>
      {m?.pared && <Cosa key={r.pared + 'p'} que={r.pared!} x={m.pared.x + dx} y={m.pared.y} obra={r.obra} d={d} />}
      {m?.suelo && <Cosa key={r.suelo + 's'} que={r.suelo!} x={m.suelo.x + dx} d={d} />}
      {alPoner && <>{boton('pared', m?.pared ? m.pared.x + dx + COSAS[r.pared!].w / 2 : w / 2, m?.pared ? m.pared.y + COSAS[r.pared!].h / 2 - 5 : m?.suelo ? Math.max(66, Math.min(98, COSAS[r.suelo!].h + 8)) : 66)}{boton('suelo', m?.suelo ? m.suelo.x + dx + COSAS[r.suelo!].w / 2 : w / 2, m?.suelo ? Math.min(34, COSAS[r.suelo!].h / 2 - 5) : 8)}</>}
    </div>
  )
}

/** Centímetros de dibujo que hay por debajo de la cosa, para su sombra. Como en `arte/sala.py` */
const BAJO = { pared: 4, suelo: 6 }
function Cosa({ que, x, y = 0, obra, d }: { que: string; x: number; y?: number; obra?: string; d: Datos }) {
  const c = COSAS[que], bajo = que === 'gigante' ? 9.3 : BAJO[c.en], o = obra && d.obras.find(z => z.id === obra)
  return (
    <div className={`cosa en${c.en} ${que}` + (c.luz ? ' alumbra' : '')} style={{ left: cm(x), bottom: `calc(${Math.round((y - bajo) * 100) / 100} * var(--cm) + var(--frente))`, width: cm(c.w), height: cm(c.h + bajo), '--luz': c.luz } as CSSProperties}>
      {c.luz && <i className="brillo" />}
      {que === 'cuadro' && <span className="lienzo">{o && <Portada obra={o} numero={1} src={o.portada ?? d.tomos.find(t => t.obraId === o.id && t.portada)?.portada} />}</span>}
      {que === 'ventana' && <span className="cielo"><i /></span>}
      <img src={arte('s-' + que)} alt="" draggable={false} />
      {que === 'reloj' && <Agujas />}
    </div>
  )
}

/** El reloj va en hora. */
function Agujas() {
  const [t, pon] = useState(() => new Date())
  useEffect(() => { const i = setInterval(() => pon(new Date()), 20_000); return () => clearInterval(i) }, [])
  const m = t.getMinutes() + t.getSeconds() / 60
  return <><i className="aguja horas" style={{ rotate: `${(t.getHours() % 12) * 30 + m / 2}deg` }} /><i className="aguja" style={{ rotate: `${m * 6}deg` }} /></>
}
