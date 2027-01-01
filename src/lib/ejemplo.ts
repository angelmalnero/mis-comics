import { db } from './db'
import { claveSala } from './salas'
import { idTomo, type Formato, type Obra, type Sala, type Sitio, type Tomo } from './tipos'

const imagenes = import.meta.glob('../ejemplo/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** Se guarda la imagen entera, no su dirección: así sigue viéndose tras actualizar la app. */
async function enDatos(url: string) {
  if (url.startsWith('data:')) return url
  const b = await (await fetch(url)).blob()
  return new Promise<string>((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = mal; r.readAsDataURL(b) })
}
const hasta = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

const FORMATO: Record<string, Formato> = { faro: 'blanda', gatos: 'dura', cobalto: 'grapa', noche: 'grapa', dragon: 'fina', marea: 'omnibus', hilos: 'dura', sidra: 'blanda' }

/** Colección inventada para ver la app funcionando. Se quita entera desde Ajustes. */
export async function cargaEjemplo() {
  const listas = Object.fromEntries(await Promise.all(Object.entries(imagenes).map(async ([k, u]) => [k, await enDatos(u)])))
  const img = (n: string): string => listas[`../ejemplo/${n}.webp`]
  const t = Date.now(), sitios: Sitio[] = [
    { id: 'ej-e1', nombre: 'Estantería 1', tipo: 'madera', donde: 'salón', creado: t, luz: true, adornos: [{ que: 'planta', balda: 1, lado: 'derecha' }, { que: 'robot', balda: 2, lado: 'centro' }, { que: 'globo', balda: 3, lado: 'izquierda' }, { que: 'heroe', balda: 3, lado: 'derecha' }], ejemplo: true },
    { id: 'ej-c1', nombre: 'Caja 1', tipo: 'carton', donde: 'trastero', creado: t + 1, ejemplo: true },
    { id: 'ej-c2', nombre: 'Caja 2', tipo: 'larga', donde: 'trastero', creado: t + 2, ejemplo: true },
    { id: 'ej-v1', nombre: 'Vitrina', tipo: 'vitrina', donde: 'salón', creado: t + 3, adornos: [{ que: 'villano', balda: 2, lado: 'derecha' }, { que: 'trofeo', balda: 3, lado: 'centro' }], ejemplo: true },
  ]
  const salas: Sala[] = [
    { id: claveSala('salón', true), pared: 'petroleo', papel: 'listones', suelo: 'claro', alfombra: 'persa', techo: 'guirnalda', rincones: [{ tras: '', pared: 'cuadro', obra: 'ej-cobalto', suelo: 'gato' }, { tras: 'ej-e1', suelo: 'pie' }, { tras: 'ej-v1', pared: 'ventana' }], ejemplo: true },
    { id: claveSala('trastero', true), papel: 'ladrillo', pared: 'blanca', suelo: 'terrazo', rincones: [{ tras: 'ej-c2', suelo: 'recreativa' }], ejemplo: true },
  ]
  type E = [string, string, string, number, number[], string | undefined, string, string, string, number, 'abierta' | 'cerrada']
  const lista: E[] = [
    ['faro', 'Faro Norte', 'faro-1', 18, [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13], 'ej-e1', '#0b5f6c', 'Irene Valdés', 'Bruma', 895, 'cerrada'],
    ['gatos', 'La costa de los gatos', 'gatos', 1, [1], 'ej-v1', '#a83440', 'Marcos Llera y Ana Prieto', 'Marejada', 2400, 'cerrada'],
    ['cobalto', 'Brigada Cobalto', 'cobalto', 8, hasta(8), 'ej-c2', '#1737a8', 'Teo Bravo', 'Bruma', 330, 'cerrada'],
    ['noche', 'Turno de noche', 'noche', 9, [1, 2, 4, 5, 6], 'ej-c1', '#3a2c84', 'Lía Montes', 'Farola', 330, 'cerrada'],
    ['dragon', 'Kiwa y el dragón de té', 'dragon', 14, [1, 2, 3], 'ej-e1', '#a52f61', 'Nora Seo', 'Marejada', 995, 'abierta'],
    ['marea', 'Marea Negra', 'marea', 1, [1], 'ej-v1', '#a80f22', 'Hugo Cueto', 'Farola', 3500, 'cerrada'],
    ['hilos', 'Los hilanderos', 'hilos', 6, [1, 3, 4, 6], undefined, '#5d1c86', 'Clara Rey', 'Bruma', 1650, 'cerrada'],
    ['sidra', 'Planeta Sidra', 'sidra', 1, [1], 'ej-e1', '#2a6b37', 'Pelayo Solís', 'Marejada', 1800, 'cerrada'],
  ]
  const obras: Obra[] = lista.map(([id, titulo, por, total, , , color, autores, editorial, precio, estado], i) => ({
    id: 'ej-' + id, titulo, tipo: total === 1 ? 'unico' : 'serie', estado, total, autores, editorial, color, precio, portada: img(por), formato: FORMATO[id],
    ...(id === 'faro' ? { panorama: img('faro-lomos') } : {}), creado: t - i, tocado: t - i, ejemplo: true,
  }))
  const tomos: Tomo[] = lista.flatMap(([id, , , total, mios, sitioId]) => hasta(total).filter(n => mios.includes(n) || id === 'faro').map(numero => ({
    id: idTomo('ej-' + id, numero), obraId: 'ej-' + id, numero, loTengo: mios.includes(numero), leido: numero < 4,
    // Los cuatro últimos de Faro Norte están en la caja, para ver una serie repartida
    ...(mios.includes(numero) ? { sitioId: id === 'faro' && numero > 9 ? 'ej-c1' : sitioId } : {}),
    ...(id === 'faro' ? { portada: img(`faro-${((numero - 1) % 6) + 1}`) } : {}),
  })))
  await db.transaction('rw', db.obras, db.tomos, db.sitios, db.salas, async () => { await db.sitios.bulkPut(sitios); await db.salas.bulkPut(salas); await db.obras.bulkPut(obras); await db.tomos.bulkPut(tomos) })
}

export async function quitaEjemplo() {
  await db.transaction('rw', db.obras, db.tomos, db.sitios, db.salas, async () => {
    await db.salas.filter(s => !!s.ejemplo).delete()
    const ids = (await db.obras.toArray()).filter(o => o.ejemplo).map(o => o.id), cajas = (await db.sitios.toArray()).filter(s => s.ejemplo).map(s => s.id)
    await db.tomos.where('obraId').anyOf(ids).delete()
    await db.obras.bulkDelete(ids)
    await db.tomos.where('sitioId').anyOf(cajas).modify(x => { delete x.sitioId })
    await db.sitios.bulkDelete(cajas)
  })
}
