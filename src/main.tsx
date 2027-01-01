import '@fontsource/shrikhand/400.css'
import '@fontsource/albert-sans/400.css'
import '@fontsource/albert-sans/600.css'
import '@fontsource/albert-sans/800.css'
import './estilo.css'
import { App as Movil } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { Component, StrictMode, useEffect, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { db, useDatos } from './lib/db'
import { arranca, useSinc } from './lib/enchufe'
import { cargaEjemplo } from './lib/ejemplo'
import { preparaSinRed } from './lib/instala'
import { DEMO } from './lib/tipos'
import { preparaAspecto, useOscuro } from './lib/aspecto'
import { salaDe } from './lib/salas'
import { Aviso } from './piezas/Aviso'
import { Viva, useRuta } from './piezas/base'
import { ambiente, paredDe } from './piezas/Cuarto'
import { conNombres } from './lib/formatos'
import { Ajustes } from './pantallas/Ajustes'
import { Casa, UnSitio } from './pantallas/Almacen'
import { Anadir } from './pantallas/Anadir'
import { Charla } from './pantallas/Charla'
import { Coleccion } from './pantallas/Coleccion'
import { Faltan, Pedido } from './pantallas/Faltan'
import { Ficha } from './pantallas/Ficha'
import { Habitacion } from './pantallas/Habitacion'

const MENU = [
  ['', 'Muebles', 'M4 3h16v18H4zM4 9h16M4 15h16M8 4.500V9M11 5v4M15 10.500V15M12 11v4M8 16.500V21'],
  ['lista', 'Colección', 'M4 4h4v16H4zM10 4h4v16h-4zM16.500 5l3.500-.8 2 15.300-3.500.8z'],
  ['anadir', 'Añadir', 'M12 5v14M5 12h14'],
  ['faltan', 'Me faltan', 'M5 4h5v16H5zM14 4h5v16h-5z'],
  ['tomo', 'Tomo', 'M4 8h16v12H4zM4 8 1.500 6M20 8l2.500-2M9 13v1.500M15 13v1.500M10 17h4'],
] as const
const SECCION: Record<string, string> = { obra: 'lista', ajustes: '', sitio: '', sala: '', almacen: '', pedido: 'faltan' }

function App() {
  const { ruta: [r = '', id = '', n], viva } = useRuta(), d = useDatos(), s = useSinc(), noche = useOscuro()
  // Arriba del todo van la hora y la batería: claras si lo de debajo es oscuro
  const sala = d?.sitios[0] && salaDe(d, d.sitios[0].donde), oscuro = noche || r === 'obra' || (paredDe(sala).oscura && (r === '' || r === 'almacen' || r === 'tomo'))
  useEffect(() => { if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: oscuro ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar: SystemBarType.StatusBar }).catch(() => {}) }, [oscuro])
  useEffect(() => { if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: noche ? SystemBarsStyle.Dark : SystemBarsStyle.Light, bar: SystemBarType.NavigationBar }).catch(() => {}) }, [noche])
  // Tomo está en la primera habitación
  useEffect(() => { for (const [k, v] of Object.entries(ambiente(sala))) document.documentElement.style.setProperty(k, v as string) }, [sala])
  if (!d) return <main />
  const aqui = SECCION[r] ?? r
  return <Viva value={viva}>
    {s.fase === 'mal' && r !== 'ajustes' && <a className="problema" href="#/ajustes">El móvil y el ordenador no se están sincronizando. Ver por qué</a>}
    {r === 'lista' ? <Coleccion d={d} /> : r === 'sitio' ? <UnSitio key={id} d={d} id={id} busca={n} /> : r === 'sala' ? <Habitacion key={id} d={d} donde={id} /> : r === 'obra' ? <Ficha d={d} id={id} n={+n! || undefined} /> : r === 'anadir' ? <Anadir d={d} />
      : r === 'faltan' ? <Faltan d={conNombres(d)} /> : r === 'pedido' ? <Pedido d={conNombres(d)} /> : r === 'tomo' ? <Charla d={d} /> : r === 'ajustes' ? <Ajustes d={d} /> : <Casa d={d} />}
    <Aviso />
    <nav className="menu" aria-label="Secciones" style={{ '--en': MENU.findIndex(m => m[0] === aqui) } as CSSProperties}><i className="marcador" />{MENU.map(([k, t, p]) => <a key={k} href={`#/${k}`} className={k === 'anadir' ? 'mas' : ''} aria-current={aqui === k ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={p} /></svg><span>{t}</span></a>)}</nav>
  </Viva>
}

class Red extends Component<{ children: ReactNode }, { mal?: Error }> {
  state: { mal?: Error } = {}
  static getDerivedStateFromError(mal: Error) { return { mal } }
  render() { return this.state.mal ? <main className="vacia"><h1>Algo ha fallado</h1><p>Tus cómics siguen guardados. Cierra la app y vuelve a abrirla.</p><button className="boton" onClick={() => { location.hash = '#/'; location.reload() }}>Volver a empezar</button></main> : this.props.children }
}

if (Capacitor.isNativePlatform()) Movil.addListener('backButton', () => (/^#?\/?$/.test(location.hash) ? Movil.exitApp() : history.back()))
preparaAspecto()
arranca()
preparaSinRed()
if (DEMO) db.obras.count().then(n => { if (!n) cargaEjemplo() })
createRoot(document.getElementById('app')!).render(<StrictMode><Red><App /></Red></StrictMode>)
