import { Capacitor } from '@capacitor/core'
import { useState } from 'react'
import { conecta, desconecta, sincAhora, useSinc } from '../lib/enchufe'

const GUIA = 'https://github.com/angelmalnero/mis-comics#base-de-datos'
// En el ordenador la app y la API están en la misma dirección; en el móvil hay que decirle cuál es
const MOVIL = Capacitor.isNativePlatform()

export function Sincronizar() {
  const s = useSinc(), [url, ponUrl] = useState(''), [clave, ponClave] = useState(''), [mal, ponMal] = useState(''), [va, ponVa] = useState(false), [corta, ponCorta] = useState(false)
  if (s.conexion) return (
    <section className="tramo tarjeta"><h2>Móvil y ordenador</h2>
      <p role="status" className={s.fase === 'mal' ? 'mal' : ''}>{s.texto}{s.fase === 'bien' && s.cuando && ` Última vez, a las ${new Date(s.cuando).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.`}</p>
      {!MOVIL && <p>Dirección para el móvil: <b className="direccion">{new URL(s.conexion.url).host}</b></p>}
      <div className="botones"><button className="borde" disabled={s.fase === 'haciendo'} onClick={sincAhora}>Sincronizar ahora</button><button className="enlace" onClick={() => ponCorta(true)}>Desconectar este aparato</button></div>
      {corta && <div className="confirma"><p>Tus cómics se quedan aquí y en la base de datos, pero los cambios dejarán de pasar de un lado a otro.</p><div className="botones"><button className="borde" onClick={async () => { await desconecta(); ponCorta(false) }}>Desconectar</button><button className="plano" onClick={() => ponCorta(false)}>Seguir conectado</button></div></div>}
    </section>
  )
  return (
    <section className="tramo tarjeta"><h2>Móvil y ordenador</h2>
      <p>Entra con tu contraseña en los dos y tendrán siempre lo mismo. Sin conexión puedes seguir apuntando; se pone al día al volver. <a href={GUIA} target="_blank" rel="noreferrer">Cómo se prepara</a></p>
      <form className="formulario corto" onSubmit={async e => { e.preventDefault(); ponMal(''); ponVa(true); try { await conecta({ url: MOVIL ? url : location.origin, clave }); ponClave('') } catch (x) { ponMal((x as Error).message) } finally { ponVa(false) } }}>
        {MOVIL && <label>Dirección<input value={url} onChange={e => ponUrl(e.target.value)} placeholder="mis-comics.tu-cuenta.workers.dev" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>}
        <label>Contraseña<input type="password" value={clave} onChange={e => ponClave(e.target.value)} autoComplete="current-password" required /></label>
        {mal && <p className="mal" role="alert">{mal}</p>}
        <button className="boton" disabled={va}>{va ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </section>
  )
}
