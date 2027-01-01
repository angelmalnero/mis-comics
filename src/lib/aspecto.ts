import { useSyncExternalStore } from 'react'

/** Claro u oscuro. Es cosa de cada aparato: no se sincroniza. `index.html` hace esta misma cuenta antes de pintar nada. */
export const ASPECTOS = { auto: 'Automático', claro: 'Claro', oscuro: 'Oscuro' } as const
export type Aspecto = keyof typeof ASPECTOS
export const esOscuro = (a: string | null, sistema: boolean) => a === 'oscuro' || (a !== 'claro' && sistema)

const CLAVE = 'aspecto', oyen = new Set<() => void>()
const sistema = () => matchMedia('(prefers-color-scheme: dark)')
const guardado = () => { try { return localStorage.getItem(CLAVE) } catch { return null } }
let actual: string | null | undefined
const dame = (): Aspecto => { const a = (actual ??= guardado() ?? 'auto'); return a === 'claro' || a === 'oscuro' ? a : 'auto' }

function pinta() {
  const o = esOscuro(dame(), sistema().matches), e = document.documentElement
  if (o) e.dataset.oscuro = ''; else delete e.dataset.oscuro
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', o ? '#191217' : '#f6f4f5')
  oyen.forEach(f => f())
}
export function ponAspecto(a: Aspecto) {
  actual = a; try { localStorage.setItem(CLAVE, a) } catch { /* sin guardar, dura hasta cerrar */ }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return pinta()
  // Apagar y encender no se ven igual: las dos animaciones están en `src/estilo.css`
  document.documentElement.dataset.va = esOscuro(dame(), sistema().matches) ? 'apaga' : 'enciende'
  const t = document.startViewTransition(pinta), nada = () => {}
  t.ready.catch(nada); t.updateCallbackDone.catch(nada); t.finished.catch(nada)
}
export function preparaAspecto() { pinta(); sistema().addEventListener('change', pinta) }
const oye = (f: () => void) => { oyen.add(f); return () => { oyen.delete(f) } }
export const useAspecto = () => useSyncExternalStore(oye, dame)
export const useOscuro = () => useSyncExternalStore(oye, () => 'oscuro' in document.documentElement.dataset)
