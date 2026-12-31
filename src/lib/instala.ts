import { Capacitor } from '@capacitor/core'
import { DEMO } from './tipos'

/** Deja la web lista para abrirse sin conexión. En la APK no hace nada. */
export async function preparaSinRed() {
  if (!import.meta.env.PROD || DEMO || Capacitor.isNativePlatform() || !('serviceWorker' in navigator)) return
  try {
    const r = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    // Una ventana puede pasar días abierta: al volver a ella se mira si hay versión nueva
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}) })
  } catch { /* sin esto la web funciona igual, pero con conexión */ }
}
