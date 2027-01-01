import { useEffect, useRef, useSyncExternalStore } from 'react'

type A = { id: number; texto: string; deshacer?: () => unknown; fiesta?: boolean }
let ahora: A | undefined, n = 0
const oyen = new Set<() => void>(), pon = (a?: A) => { ahora = a; oyen.forEach(f => f()) }

/** Dice lo que acaba de pasar y deja deshacerlo. Se va solo. */
export const avisa = (texto: string, deshacer?: () => unknown, fiesta?: boolean) => pon({ id: ++n, texto, deshacer, fiesta })

export function Aviso() {
  const a = useSyncExternalStore(f => { oyen.add(f); return () => { oyen.delete(f) } }, () => ahora)
  const r = useRef<HTMLDivElement>(null)
  // En la capa de arriba, para que también se vea con una hoja abierta
  useEffect(() => { const e = r.current; if (!a || !e?.showPopover) return; e.showPopover(); return () => e.hidePopover() }, [a])
  useEffect(() => { if (!a) return; const t = setTimeout(() => pon(), a.deshacer ? 6000 : 3500); return () => clearTimeout(t) }, [a])
  return <div className="porta" role="status"><div className="avisos" popover="manual" ref={r}>{a && <div className={'tostada' + (a.fiesta ? ' fiesta' : '')} key={a.id}><span>{a.texto}</span>{a.deshacer && <button onClick={() => { a.deshacer!(); pon() }}>Deshacer</button>}</div>}</div></div>
}

const PAPELES = ['#a81c35', '#ffc62e', '#0b7c8c', '#2f6fb0', '#e2457c']
/** Papelitos cuando se completa una serie. */
export function celebra() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const c = document.createElement('div'); c.className = 'papelitos'; c.ariaHidden = 'true'; document.body.append(c)
  const w = innerWidth, h = innerHeight
  const l = Array.from({ length: 42 }, (_, i) => {
    const p = document.createElement('i'); p.style.background = PAPELES[i % PAPELES.length]; c.append(p)
    const x = (Math.random() - .5) * Math.min(w, 760), y = -h * (.2 + Math.random() * .35), g = Math.random() * 900 - 450
    return p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${x * .8}px,${y}px) rotate(${g / 2}deg)`, opacity: 1, offset: .35, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: `translate(${x}px,${h * .5}px) rotate(${g}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }).finished
  })
  Promise.allSettled(l).then(() => c.remove())
}
