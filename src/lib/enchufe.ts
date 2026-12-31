import { useSyncExternalStore } from 'react'
import { alCambiar, db } from './db'
import { ErrorSinc, comprueba, sincroniza, type Conexion } from './sinc'
import { DEMO } from './tipos'

export type Estado = { conexion?: Conexion; fase: 'apagada' | 'haciendo' | 'bien' | 'espera' | 'mal'; texto: string; cuando?: number }
let estado: Estado = { fase: 'apagada', texto: '' }
const oyentes = new Set<() => void>()
const pon = (e: Partial<Estado>) => { estado = { ...estado, ...e }; oyentes.forEach(f => f()) }
export const useSinc = () => useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f) }, () => estado)

let enMarcha: Promise<void> | undefined, otra = false, reloj: ReturnType<typeof setTimeout> | undefined

/** Una sincronización cada vez. Si llegan cambios mientras tanto, se hace otra al acabar. */
export function sincAhora(): Promise<void> {
  if (!estado.conexion) return Promise.resolve()
  if (enMarcha) { otra = true; return enMarcha }
  const c = estado.conexion
  pon({ fase: 'haciendo', texto: 'Sincronizando…' })
  enMarcha = (async () => {
    try { do { otra = false; await sincroniza(c) } while (otra); if (estado.conexion === c) pon({ fase: 'bien', texto: 'Todo sincronizado.', cuando: Date.now() }) }
    catch (e) { if (estado.conexion === c) pon(e instanceof ErrorSinc ? { fase: e.pasajero ? 'espera' : 'mal', texto: e.message } : { fase: 'espera', texto: 'No ha podido ser. Lo intento luego.' }) }
    finally { enMarcha = undefined }
  })()
  return enMarcha
}

/** Vale escrita de cualquier manera: con o sin https, con barra o copiada de otra pantalla. Siempre cifrada, salvo en este mismo ordenador. */
export function direccion(t: string) {
  let u: URL
  try { u = new URL(/^https?:\/\//i.test(t.trim()) ? t.trim() : `https://${t.trim()}`) } catch { throw new ErrorSinc('Esa dirección no está bien escrita.') }
  if (u.protocol === 'http:' && u.hostname !== 'localhost') u.protocol = 'https:'
  return u.origin
}

export async function conecta(c: Conexion) {
  c = { url: direccion(c.url), clave: c.clave.trim() }
  await comprueba(c)
  await db.aparato.put({ clave: 'conexion', valor: c })
  pon({ conexion: c })
  await sincAhora()
}

/** Los cómics se quedan aquí y en la base de datos; solo dejan de hablarse. */
export async function desconecta() {
  await db.aparato.bulkDelete(['conexion', 'base'])
  pon({ conexion: undefined, fase: 'apagada', texto: '', cuando: undefined })
}

export async function arranca() {
  if (DEMO) return
  const c = (await db.aparato.get('conexion'))?.valor as Conexion | undefined
  if (c?.url) { pon({ conexion: c }); sincAhora() }
  alCambiar.add(() => { if (!estado.conexion) return; clearTimeout(reloj); reloj = setTimeout(sincAhora, 3000) })
  addEventListener('online', () => sincAhora())
  document.addEventListener('visibilitychange', () => sincAhora())
  setInterval(() => { if (!document.hidden && estado.fase !== 'mal') sincAhora() }, 60_000)
}
