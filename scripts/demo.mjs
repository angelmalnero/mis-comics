// Junta la app entera en un solo HTML para enseñarla: npm run demo
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const d = 'demo/assets/', f = readdirSync(d), js = f.filter(x => x.endsWith('.js')), css = f.filter(x => x.endsWith('.css'))
if (js.length !== 1) throw new Error('Se esperaba un solo archivo de código: ' + js)
const codigo = readFileSync(d + js[0], 'utf8').replace(/<\/script/gi, '<\\/script')
writeFileSync('demo/mis-comics.html', `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Mis cómics, versión de prueba</title>
<meta name="claude:search" content="App para llevar una colección de cómics: estantería en 3D, carrusel de tomos, los que faltan, un almacén con cajas y estanterías dibujadas, pedidos por presupuesto y una caja de cartón llamada Tomo a la que preguntar dónde está cada cómic. Roja y amarilla, con una colección inventada de ejemplo.">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css.map(c => readFileSync(d + c, 'utf8')).join('')}</style></head>
<body><div id="app"></div><script type="module">${codigo}</script></body></html>`)
