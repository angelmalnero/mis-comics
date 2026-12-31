import { useState } from 'react'
import { conecta, desconecta, sincAhora, useSinc } from '../lib/enchufe'

const NOMBRE = 'mis-comics-datos'
const REPO = `https://github.com/new?name=${NOMBRE}&visibility=private&description=${encodeURIComponent('Datos de la app Mis cómics')}`
const LLAVE = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Mis cómics')}&description=${encodeURIComponent('Sincronizar la app Mis cómics')}&expires_in=365&contents=write`

export function Sincronizar() {
  const s = useSinc(), [repo, ponRepo] = useState(''), [token, ponToken] = useState(''), [mal, ponMal] = useState(''), [va, ponVa] = useState(false), [corta, ponCorta] = useState(false)
  if (s.conexion) return (
    <section className="tramo"><h2>Móvil y ordenador</h2>
      <p role="status" className={s.fase === 'mal' ? 'mal' : ''}>{s.texto}{s.fase === 'bien' && s.cuando && ` Última vez, a las ${new Date(s.cuando).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.`}</p>
      <div className="botones"><button className="borde" disabled={s.fase === 'haciendo'} onClick={sincAhora}>Sincronizar ahora</button><button className="enlace" onClick={() => ponCorta(true)}>Desconectar este aparato</button></div>
      {corta && <div className="confirma"><p>Tus cómics se quedan aquí y en GitHub, pero los cambios dejarán de pasar de un lado a otro.</p><div className="botones"><button className="borde" onClick={async () => { await desconecta(); ponCorta(false) }}>Desconectar</button><button className="plano" onClick={() => ponCorta(false)}>Seguir conectado</button></div></div>}
    </section>
  )
  return (
    <section className="tramo"><h2>Móvil y ordenador</h2>
      <p>Conéctalos y lo que apuntes en uno aparece en el otro. Los datos van a un repositorio privado tuyo de GitHub, gratis.</p>
      <ol className="pasos">
        <li><b>Crea el sitio para los datos.</b> Solo la primera vez. Déjalo en privado y vacío. <a href={REPO} target="_blank" rel="noreferrer">Crear en GitHub</a></li>
        <li><b>Crea una llave.</b> En «Repository access» elige «Only select repositories» y marca {NOMBRE}. Al final, pulsa «Generate token» y cópiala. <a href={LLAVE} target="_blank" rel="noreferrer">Crear la llave</a></li>
        <li><b>Pégala aquí.</b> En el otro aparato repite los pasos 2 y 3.</li>
      </ol>
      <form className="formulario corto" onSubmit={async e => { e.preventDefault(); ponMal(''); ponVa(true); try { await conecta({ repo, token }); ponToken('') } catch (x) { ponMal((x as Error).message) } finally { ponVa(false) } }}>
        <label>Repositorio<input value={repo} onChange={e => ponRepo(e.target.value)} placeholder={`tu-usuario/${NOMBRE}`} autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>
        <label>Llave<input type="password" value={token} onChange={e => ponToken(e.target.value)} placeholder="github_pat_…" autoComplete="off" required /></label>
        {mal && <p className="mal" role="alert">{mal}</p>}
        <button className="boton" disabled={va}>{va ? 'Conectando…' : 'Conectar'}</button>
      </form>
    </section>
  )
}
