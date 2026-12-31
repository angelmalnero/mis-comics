import { useEffect, useState } from 'react'
import { ponPortadas } from '../lib/db'
import { encoge } from '../lib/imagen'
import { cambiaReparto, reparte, seSustituyen, type Reparto as R } from '../lib/portadas'
import { rangos } from '../lib/texto'
import type { Obra, Tomo } from '../lib/tipos'
import { Hoja } from '../piezas/base'

type Lista = { nombre: string; src: string }[]

/** Enseña a qué tomo va cada foto y deja cambiarlo. No guarda nada hasta que se pulsa el botón. */
export function Reparto({ obra, total, tomos, fotos, cierra }: { obra: Obra; total: number; tomos: Map<number, Tomo>; fotos: File[]; cierra: () => void }) {
  const [lista, ponLista] = useState<Lista>(), [r, ponR] = useState<R>([]), [van, ponVan] = useState(0), [malas, ponMalas] = useState<string[]>([]), [mal, ponMal] = useState(''), [guardando, ponGuardando] = useState(false)
  useEffect(() => {
    let fuera = false
    ;(async () => {
      const buenas: Lista = [], fallan: string[] = []
      // De una en una: muchas fotos grandes a la vez dejan sin memoria al móvil
      for (const [i, f] of fotos.entries()) {
        if (fuera) return
        ponVan(i + 1)
        try { buenas.push({ nombre: f.name, src: await encoge(f) }) } catch { fallan.push(f.name) }
      }
      if (fuera) return
      ponMalas(fallan); ponR(reparte(buenas.map(b => b.nombre), obra.titulo, total, tomos)); ponLista(buenas)
    })()
    return () => { fuera = true }
  }, [fotos])

  const pierden = seSustituyen(r, tomos), cuantas = r.filter(n => n !== null).length
  const guarda = async () => {
    ponGuardando(true)
    try { await ponPortadas(obra.id, new Map(lista!.flatMap((x, i): [number, string][] => (r[i] === null ? [] : [[r[i], x.src]])))); cierra() }
    catch { ponMal('No se han podido guardar. No he cambiado ninguna.'); ponGuardando(false) }
  }
  return (
    <Hoja titulo="Repartir portadas" cierra={cierra}>
      {!lista ? <p role="status">Preparando {van} de {fotos.length}…</p> : <>
        {!!malas.length && <p className="mal" role="alert">No puedo leer {malas.join(', ')}. Prueba con otra foto.</p>}
        {!!lista.length && <>
          <p>Mira que cada foto vaya a su tomo. Si eliges uno que ya tiene otra foto, se cambian entre ellas.</p>
          <ul className="reparto">{lista.map((x, i) => {
            const n = r[i]
            return (
              <li key={i} className={n === null ? 'nousa' : ''}>
                <img className="portada" src={x.src} alt="" />
                <div>
                  <label><span className="nombre">{x.nombre}</span><select aria-label={`Tomo para ${x.nombre}`} value={n ?? ''} onChange={e => ponR(cambiaReparto(r, i, +e.target.value || null))}>
                    <option value="">No usar</option>
                    {Array.from({ length: total }, (_, k) => k + 1).map(k => <option key={k} value={k}>Tomo {k}{tomos.get(k)?.loTengo ? '' : ', te falta'}</option>)}
                  </select></label>
                  {n !== null && pierden.includes(n) && <p className="mal">Sustituye la portada que ya tiene.</p>}
                </div>
              </li>
            )
          })}</ul>
          {!!pierden.length && <p className="nota2" role="status">Vas a cambiar {pierden.length === 1 ? 'la portada del tomo' : 'las portadas de los tomos'} {rangos(pierden)}. {pierden.length === 1 ? 'La de ahora se pierde' : 'Las de ahora se pierden'}.</p>}
          {mal && <p className="mal" role="alert">{mal}</p>}
          <button className="boton" disabled={!cuantas || guardando} onClick={guarda}>{cuantas === 1 ? 'Guardar 1 portada' : `Guardar ${cuantas} portadas`}</button>
        </>}
      </>}
    </Hoja>
  )
}
