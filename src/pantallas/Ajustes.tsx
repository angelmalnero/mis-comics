import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { useState } from 'react'
import { ASPECTOS, ponAspecto, useAspecto, type Aspecto } from '../lib/aspecto'
import { copia, lee, recupera } from '../lib/copia'
import { cargaEjemplo, quitaEjemplo } from '../lib/ejemplo'
import { DEMO, type Datos } from '../lib/tipos'
import { Cabeza } from '../piezas/base'
import { Sincronizar } from './Sincronizar'

export function Ajustes({ d }: { d: Datos }) {
  const [msg, pon] = useState(''), [nueva, ponNueva] = useState<Datos>()
  const aspecto = useAspecto(), hayEjemplo = d.obras.some(o => o.ejemplo)
  const guarda = async () => {
    const nombre = `mis-comics-${new Date().toLocaleDateString('sv')}.json`, texto = await copia()
    if (Capacitor.isNativePlatform()) {
      const { uri } = await Filesystem.writeFile({ path: nombre, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 })
      try { await Share.share({ title: nombre, files: [uri] }); return pon('Copia lista.') } catch { return }
    }
    const archivo = new File([texto], nombre, { type: 'application/json' })
    if (navigator.canShare?.({ files: [archivo] })) { try { await navigator.share({ files: [archivo] }); return pon('Copia lista.') } catch (e) { if ((e as Error).name === 'AbortError') return } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    pon('Copia lista. Guárdala fuera del móvil.')
  }
  return (
    <main>
      <Cabeza titulo="Ajustes" vuelve="" />
      <div className="ancho ajustes">
        {DEMO ? <section className="tramo tarjeta"><h2>Versión de prueba</h2><p>Trastea sin miedo. No apuntes aquí tu colección de verdad: desde esta versión no se puede sacar una copia.</p></section> : <><Sincronizar /><section className="tramo tarjeta"><h2>Copia de seguridad</h2><p>Guarda una de vez en cuando fuera del móvil, por si acaso. Recuperarla sustituye lo que haya, también en el otro aparato si están conectados.</p>
          <div className="botones"><button className="boton" onClick={guarda}>Guardar copia</button>
            <label className="borde foto">Recuperar copia<input type="file" accept="application/json,.json" onChange={async e => { const a = e.target.files?.[0]; e.target.value = ''; if (!a) return; try { ponNueva(lee(await a.text())); pon('') } catch (x) { pon((x as Error).message) } }} /></label></div>
          {nueva && <div className="confirma"><p>La copia tiene {nueva.obras.length} títulos y {nueva.sitios.length} sitios. Sustituirá todo lo que hay ahora.</p><div className="botones"><button className="boton" onClick={async () => { await recupera(nueva); ponNueva(undefined); pon('Copia recuperada.') }}>Sustituir</button><button className="borde" onClick={() => ponNueva(undefined)}>Dejarlo como está</button></div></div>}
          {msg && <p className="nota2" role="status">{msg}</p>}
        </section></>}
        <section className="tramo tarjeta"><h2>Aspecto</h2><div className="segmento">{(Object.keys(ASPECTOS) as Aspecto[]).map(k => <button key={k} aria-pressed={aspecto === k} onClick={() => ponAspecto(k)}>{ASPECTOS[k]}</button>)}</div><p>Automático sigue lo que tenga puesto este aparato. De noche también se apaga la luz de tus habitaciones y se encienden las lámparas.</p></section>
        <section className="tramo tarjeta"><h2>Colección de ejemplo</h2><p>Cómics inventados para ver cómo funciona todo. Quitarla no toca los tuyos.</p>
          <button className="borde" onClick={hayEjemplo ? quitaEjemplo : cargaEjemplo}>{hayEjemplo ? 'Quitar el ejemplo' : 'Poner el ejemplo'}</button></section>
      </div>
    </main>
  )
}
