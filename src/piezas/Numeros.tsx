import { useState } from 'react'
import { escribeRangos, leeRangos } from '../lib/texto'

/** Los tomos que tienes: tocando los números o escribiéndolos. */
export function Numeros({ titulo, valor, pon, total, ya = [] }: { titulo: string; valor: string; pon: (v: string) => void; total?: number | null; /** los que ya están apuntados */ ya?: number[] }) {
  const puestos = leeRangos(valor) ?? [], ultimo = Math.max(0, ...puestos.filter(n => n < 1000), ...ya)
  const [mas, ponMas] = useState(0), hasta = total ? Math.min(total, 999) : Math.min(999, Math.max(12, Math.ceil((ultimo + 1) / 6) * 6) + mas)
  const toca = (n: number) => pon(escribeRangos(puestos.includes(n) ? puestos.filter(x => x !== n) : [...puestos, n]))
  return (
    <div className="elige">
      <label>{titulo}<input value={valor} onChange={e => pon(e.target.value)} placeholder="1-6, 8" autoComplete="off" /></label>
      <div className="numeros chicos" role="group" aria-label="Toca los que tienes">
        {Array.from({ length: hasta }, (_, i) => i + 1).map(n => <button type="button" key={n} disabled={ya.includes(n)} aria-pressed={puestos.includes(n) || ya.includes(n)} onClick={() => toca(n)}>{n}</button>)}
        {!total && hasta < 999 && <button type="button" className="masnumeros" onClick={() => ponMas(mas + 12)}>Más</button>}
      </div>
    </div>
  )
}
