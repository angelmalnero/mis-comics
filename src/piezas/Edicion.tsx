import { useState } from 'react'
import { EDICIONES, FORMATOS, LISTA_FORMATOS } from '../lib/formatos'
import type { Formato } from '../lib/tipos'

type V = { formato?: Formato; edicion?: string }

/** Formato y edición. Elegir una edición que siempre sale igual rellena también el formato. */
export function Edicion({ valor, pon }: { valor: V; pon: (v: V) => void }) {
  const conocida = EDICIONES.some(e => e.nombre === valor.edicion), [otra, ponOtra] = useState(false), escribe = otra || (!!valor.edicion && !conocida)
  return <>
    <div className="dos">
      <label>Formato<select value={valor.formato ?? ''} onChange={e => pon({ ...valor, formato: (e.target.value || undefined) as Formato | undefined })}><option value="">No lo sé</option>{LISTA_FORMATOS.map(f => <option key={f} value={f}>{FORMATOS[f].nombre}</option>)}</select></label>
      <label>Edición<select value={escribe ? '+' : valor.edicion ?? ''} onChange={e => {
        const v = e.target.value
        ponOtra(v === '+')
        pon({ formato: valor.formato ?? EDICIONES.find(x => x.nombre === v)?.formato, edicion: v === '+' ? undefined : v || undefined })
      }}><option value="">Ninguna</option>{EDICIONES.map(x => <option key={x.nombre}>{x.nombre}</option>)}<option value="+">Otra…</option></select></label>
    </div>
    {escribe && <label>¿Qué edición?<input value={valor.edicion ?? ''} onChange={e => { ponOtra(true); pon({ ...valor, edicion: e.target.value || undefined }) }} /></label>}
  </>
}
