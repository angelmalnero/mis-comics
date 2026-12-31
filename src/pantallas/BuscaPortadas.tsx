import { useEffect, useState } from 'react'
import { ponHalladas } from '../lib/db'
import { colorDe, encoge } from '../lib/imagen'
import { claseIsbn, limpiaIsbn, paraLaSerie, portadasDe, sinPortada } from '../lib/libros'
import type { Obra, Tomo } from '../lib/tipos'
import { Hoja } from '../piezas/base'

/** Lo que se sabe de un ISBN ya preguntado. Sin `src` no hay portada. */
type Dato = { titulo?: string; src?: string; falla?: boolean }

/** Busca de una vez las portadas de los tomos que no la tienen y las enseña. No guarda nada hasta que se pulsa el botón. */
export function BuscaPortadas({ obra, tomos, cierra }: { obra: Obra; tomos: Tomo[]; cierra: () => void }) {
  const [filas] = useState(() => sinPortada(obra, tomos))
  const [isbn, ponIsbn] = useState<Record<number, string>>(() => Object.fromEntries(filas.map(t => [t.numero, t.isbn ?? '']))), [datos, ponDatos] = useState<Record<string, Dato>>({})
  const [fuera, ponFuera] = useState<number[]>([]), [va, ponVa] = useState(''), [mal, ponMal] = useState('')
  const codigo = (n: number) => limpiaIsbn(isbn[n]), dato = (n: number): Dato | undefined => datos[codigo(n)]
  const pendientes = [...new Set(filas.filter(t => claseIsbn(isbn[t.numero]) === 'bien' && (!dato(t.numero) || dato(t.numero)!.falla)).map(t => codigo(t.numero)))]

  const busca = async () => {
    if (!pendientes.length || va) return
    ponMal(''); ponVa('Buscando…')
    const h = await portadasDe(pendientes)
    if (!h) { ponVa(''); return ponMal('Open Library no contesta. Mira si tienes conexión y prueba otra vez.') }
    const con = pendientes.filter(x => h.get(x)?.url), nuevos: Record<string, Dato> = Object.fromEntries(pendientes.map(x => [x, { titulo: h.get(x)?.titulo }]))
    // De una en una: es una biblioteca gratuita y no hay prisa
    for (const [i, x] of con.entries()) {
      ponVa(`Descargando ${i + 1} de ${con.length}…`)
      try { const r = await fetch(h.get(x)!.url!, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw 0; nuevos[x].src = await encoge(await r.blob()) } catch { nuevos[x].falla = true }
    }
    ponDatos(d => ({ ...d, ...nuevos })); ponVa('')
  }
  useEffect(() => { busca() }, [])

  const usa = (n: number) => (fuera.includes(n) ? undefined : dato(n)?.src)
  // También se guardan los ISBN escritos aquí, aunque no tengan portada
  const nuevas = new Map(filas.filter(t => claseIsbn(isbn[t.numero]) === 'bien' && (usa(t.numero) || codigo(t.numero) !== t.isbn)).map(t => [t.numero, { isbn: codigo(t.numero), portada: usa(t.numero) }]))
  const cuantas = [...nuevas.values()].filter(x => x.portada).length, serie = paraLaSerie(obra, nuevas)
  const guarda = async () => {
    ponVa('Guardando…')
    try { await ponHalladas(obra.id, nuevas, serie ? { portada: serie, color: await colorDe(serie) } : undefined); cierra() } catch { ponVa(''); ponMal('No se han podido guardar. No he cambiado nada.') }
  }
  const dice = (n: number) => {
    const c = claseIsbn(isbn[n]), d = dato(n)
    if (c === 'vacio') return 'No sé su ISBN. Está en la contraportada.'
    if (c === 'grapa') return 'Es el código de una grapa. Las grapas no tienen ISBN y no se pueden buscar.'
    if (c === 'mal') return 'Ese ISBN no está completo. Son 13 cifras y empieza por 978 o 979.'
    if (!d) return va ? '' : 'Sin buscar todavía.'
    if (d.falla) return 'Tiene portada, pero no se ha podido descargar. Prueba otra vez.'
    return d.src ? d.titulo : d.titulo ? `${d.titulo}. No tiene portada en Open Library.` : 'No está en Open Library.'
  }
  return (
    <Hoja titulo="Buscar portadas" cierra={cierra}>
      <p>Busco por ISBN en <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>. No las tiene todas; las que falten puedes ponerlas con una foto.</p>
      <form onSubmit={e => { e.preventDefault(); busca() }}>
        <ul className="reparto">{filas.map(({ numero: n }) => {
          const src = dato(n)?.src
          return (
            <li key={n} className={src && fuera.includes(n) ? 'nousa' : ''}>
              {src ? <img className="portada" src={src} alt={`Portada encontrada para el tomo ${n}`} /> : <div className="hueca" />}
              <div>
                <label>Tomo {n}<input inputMode="numeric" placeholder="ISBN" value={isbn[n]} disabled={!!va} onChange={e => ponIsbn({ ...isbn, [n]: e.target.value })} /></label>
                <p className="dato">{dice(n)}</p>
                {src && <label className="marca"><input type="checkbox" checked={!fuera.includes(n)} onChange={e => ponFuera(e.target.checked ? fuera.filter(x => x !== n) : [...fuera, n])} />Usar esta portada</label>}
              </div>
            </li>
          )
        })}</ul>
        {!!pendientes.length && !va && <button className="borde">Buscar {pendientes.length === 1 ? 'el que falta' : `los ${pendientes.length} que faltan`}</button>}
      </form>
      {va && <p role="status">{va}</p>}
      {mal && <p className="mal" role="alert">{mal}</p>}
      {serie && !va && <p className="nota2">La serie no tenía portada: usará la del tomo {[...nuevas].find(([, x]) => x.portada === serie)![0]}.</p>}
      <button className="boton" disabled={!nuevas.size || !!va} onClick={guarda}>{cuantas ? `Guardar ${cuantas} ${cuantas === 1 ? 'portada' : 'portadas'}` : 'Guardar los ISBN'}</button>
    </Hoja>
  )
}
