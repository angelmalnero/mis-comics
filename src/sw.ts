import { PREFIJO, sobran, trato } from './lib/sinred'

// Los rellena vite.config.ts al compilar: la lista de archivos y una huella de lo que contienen
declare const __ARCHIVOS__: string[], __VERSION__: string
const yo = self as any, base: string = yo.registration.scope, ACTUAL = PREFIJO + __VERSION__, ESPERA = 4000

// La versión se guarda entera aquí y en ningún otro sitio se guarda nada: por eso no puede colarse lo de /api
yo.addEventListener('install', (e: any) => e.waitUntil((async () => {
  await (await caches.open(ACTUAL)).addAll(__ARCHIVOS__.map(a => new Request(new URL(a, base), { cache: 'reload' })))
  await yo.skipWaiting()
})()))

yo.addEventListener('activate', (e: any) => e.waitUntil((async () => {
  await Promise.all(sobran(await caches.keys(), ACTUAL).map(n => caches.delete(n)))
  await yo.clients.claim()
})()))

const guardado = async (p: Request | string) => (await (await caches.open(ACTUAL)).match(p)) ?? caches.match(p)

async function pagina(p: Request): Promise<Response> {
  // `no-cache` pregunta siempre al servidor: sin él, el navegador podría dar una página vieja que guardó por su cuenta
  const red = fetch(p.url, { cache: 'no-cache', redirect: 'manual' }), tarde = new Promise<undefined>(ok => setTimeout(ok, ESPERA))
  const r = await Promise.race([red.catch(() => undefined), tarde])
  if (r?.ok || r?.type === 'opaqueredirect') return r
  return (await (await caches.open(ACTUAL)).match(base)) ?? red
}

yo.addEventListener('fetch', (e: any) => {
  const t = trato(e.request, base)
  if (t === 'pagina') e.respondWith(pagina(e.request))
  if (t === 'archivo') e.respondWith(guardado(e.request).then(r => r ?? fetch(e.request)))
})
