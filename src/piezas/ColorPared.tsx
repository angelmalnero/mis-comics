import { PAREDES, ponPared, usePared, type Pared } from '../lib/pared'

export function ColorPared() {
  const p = usePared()
  return <fieldset><legend>Color de la pared</legend><div className="colores">{(Object.keys(PAREDES) as Pared[]).map(k => <button type="button" key={k} aria-pressed={p === k} aria-label={PAREDES[k].nombre} title={PAREDES[k].nombre} style={{ background: PAREDES[k].color }} onClick={() => ponPared(k)} />)}</div></fieldset>
}
