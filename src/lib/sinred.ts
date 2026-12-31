/** Qué hace la web sin conexión. Lo usa `src/sw.ts`, que no va en la APK: allí los archivos ya están dentro. */
export const PREFIJO = 'mis-comics-'

/**
 * - `nada`: ni se mira, va directo a internet. Todo lo de /api, lo que no sea leer y lo de otras páginas.
 * - `pagina`: abrir la app. Primero internet, para no quedarse en una versión vieja.
 * - `archivo`: código, letras e iconos. Primero lo guardado.
 */
export function trato(p: { url: string; method: string; mode: string }, base: string): 'nada' | 'pagina' | 'archivo' {
  const u = new URL(p.url), b = new URL(base)
  if (p.method !== 'GET' || u.origin !== b.origin || /^\/api(\/|$)/.test(u.pathname) || !u.pathname.startsWith(b.pathname)) return 'nada'
  if (p.mode !== 'navigate') return 'archivo'
  return [b.pathname, b.pathname + 'index.html'].includes(u.pathname) ? 'pagina' : 'nada'
}

/** Versiones guardadas que sobran. Se conserva la anterior por si hay una pestaña abierta con ella; nunca se abre la app con esa. */
export const sobran = (nombres: string[], actual: string) => nombres.filter(n => n.startsWith(PREFIJO) && n !== actual).slice(0, -1)
