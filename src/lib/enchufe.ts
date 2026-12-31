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

export async function conecta(c: Conexion) {
  c = { repo: c.repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), token: c.token.trim() }
  await comprueba(c)
  await db.aparato.put({ clave: 'conexion', valor: c })
  pon({ conexion: c })
  await sincAhora()
}

/** Los cómics se quedan aquí y en GitHub; solo dejan de hablarse. */
export async function desconecta() {
  await db.aparato.bulkDelete(['conexion', 'base'])
  pon({ conexion: undefined, fase: 'apagada', texto: '', cuando: undefined })
}

export async function arranca() {
  if (DEMO) return
  const c = (await db.aparato.get('conexion'))?.valor as Conexion | undefined
  if (c) { pon({ conexion: c }); sincAhora() }
  alCambiar.add(() => { if (!estado.conexion) return; clearTimeout(reloj); reloj = setTimeout(sincAhora, 3000) })
  addEventListener('online', () => sincAhora())
  document.addEventListener('visibilitychange', () => sincAhora())
  setInterval(() => { if (!document.hidden && estado.fase !== 'mal') sincAhora() }, 60_000)
}
