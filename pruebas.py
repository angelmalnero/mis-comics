"""Recorrido completo por la app. Uso: npm run build && npx vite preview, y en otra terminal: python3 pruebas.py"""
import json, re, shutil, sys, tempfile, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'

class Sirve(SimpleHTTPRequestHandler):
    """La web compilada y una API de pega, en un servidor que se puede apagar de verdad."""
    def log_message(self, *a): pass
    def do_GET(self):
        if not self.path.startswith('/api/'): return super().do_GET()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(b'{"secreto":1}')

def enciende(carpeta, puerto=0):
    s = ThreadingHTTPServer(('localhost', puerto), partial(Sirve, directory=carpeta)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def habitacion(g, b, err):
    """Decorar la habitación entera, desde la portada y desde un mueble; y el modo oscuro"""
    fondo = lambda: g.evaluate("getComputedStyle(document.querySelector('.cuarto')).backgroundColor"); dibujo = lambda: g.evaluate("getComputedStyle(document.querySelector('.cuarto')).backgroundImage")
    g.goto(B); quieta(); sitios = g.locator('.sitio > a').count(); g.click('.rotulo >> text="Decorar"'); expect(g.locator('.brocha')).to_be_visible(); quieta()
    g.click('.muestras >> text="Noche"'); expect(g.locator('.muestras [aria-pressed=true]')).to_have_text('Noche'); g.wait_for_timeout(600); assert fondo() == 'rgb(44, 53, 80)', fondo()
    g.click('.segmento >> text="Papel"'); g.click('.muestras >> text="Ladrillo"'); g.click('.segmento >> text="Suelo"'); g.click('.muestras >> text="Ajedrez"'); g.click('.segmento >> text="Alfombra"'); g.click('.muestras >> text="Persa"'); g.click('.segmento >> text="Techo"'); g.click('.muestras >> text="Bombillas"')
    expect(g.locator('.techo')).to_have_count(1); expect(g.locator('.alfombra')).to_have_count(1); assert 'papel-ladrillo' in dibujo() and 'suelo-ajedrez' in dibujo(), dibujo()
    def abre(que): g.locator(f'[aria-label="{que}"]').first.click(); g.wait_for_selector('dialog')
    def cerrada(): expect(g.locator('dialog')).to_have_count(0)
    abre('En el suelo: vacío'); g.click('dialog >> text="Butaca"'); cerrada(); abre('En la pared: vacío'); g.click('dialog >> text="Cuadro con tu cómic"'); g.locator('.pegatinas button').first.click(); cerrada(); expect(g.locator('.cosa')).to_have_count(2); expect(g.locator('.lienzo .portada')).to_have_count(1)
    abre('En el suelo: Butaca'); g.click('dialog >> text="Gato dormido"'); cerrada(); expect(g.locator('.gato')).to_have_count(1); expect(g.locator('.butaca')).to_have_count(0)
    abre('En el suelo: Gato dormido'); g.click('dialog >> text="Quitar"'); cerrada(); expect(g.locator('.cosa')).to_have_count(1)
    # Lo guardado sigue al recargar y sale igual en la portada
    g.click('text="Ya está"'); expect(g.locator('.casa .cuadro')).to_have_count(1); g.reload(); g.wait_for_selector('.casa'); expect(g.locator('.casa .cuadro')).to_have_count(1); assert fondo() == 'rgb(44, 53, 80)' and 'papel-ladrillo' in dibujo(); expect(g.locator('.sitio > a')).to_have_count(sitios)
    # Cambiar los muebles de orden, y de la habitación a un mueble por dentro
    d = b.new_page(viewport={'width': 390, 'height': 844}, color_scheme='dark'); d.on('pageerror', lambda e: err.append(str(e))); d.goto(B); d.click('text=Verla con'); d.wait_for_selector('.sala'); d.goto(B + '#/sala/sal%C3%B3n'); nombres = lambda: d.locator('.cuarto .sitio > a').evaluate_all("l => l.map(a => a.getAttribute('aria-label'))")
    # El resplandor de una lámpara al final no alarga la habitación
    d.locator('[aria-label="En el suelo: vacío"]').last.click(); d.click('dialog >> text="Máquina recreativa"'); expect(d.locator('.recreativa')).to_have_count(1); d.wait_for_timeout(700); assert d.evaluate("(() => { const s = document.querySelector('.suelos'); return s.scrollWidth - s.firstElementChild.offsetWidth })()") <= 1
    expect(d.locator('.muda')).to_have_count(2); antes = nombres(); d.locator('.muda button:not([disabled])').first.click(); d.wait_for_timeout(300); assert nombres() == antes[::-1], nombres(); d.locator('.demueble > a').first.click(); expect(d.locator('.condecora')).to_be_visible()
    # Oscuro porque lo dice el aparato; se cambia a mano y se queda
    color = lambda: d.evaluate("getComputedStyle(document.body).backgroundColor"); d.goto(B + '#/lista'); assert color() == 'rgb(25, 18, 23)', color()
    d.click('[aria-label="Encender la luz"]'); expect(d.locator('[aria-label="Apagar la luz"]')).to_be_visible(); assert color() == 'rgb(246, 244, 245)'; d.reload(); d.wait_for_selector('.puesto'); assert color() == 'rgb(246, 244, 245)'
    d.goto(B + '#/ajustes'); d.click('text="Automático"'); d.wait_for_timeout(600); assert color() == 'rgb(25, 18, 23)'; d.emulate_media(color_scheme='light'); d.wait_for_timeout(200); assert color() == 'rgb(246, 244, 245)'; d.close()
    # En un móvil corto la habitación cabe entera encima del menú, el título no se parte y de noche cada lámpara abre su claro
    n = b.new_context(viewport={'width': 360, 'height': 780}, color_scheme='dark', reduced_motion='reduce').new_page(); n.set_default_timeout(8000); n.on('pageerror', lambda e: errores.append(str(e))); n.goto(B); n.click('text=Verla con una colección de ejemplo'); n.wait_for_selector('.noche')
    assert n.evaluate('''() => { const r = q => document.querySelector(q).getBoundingClientRect(), t = r('.rotulo h2'); return r('.suelos').bottom <= r('nav').top + 1 && r('.sitio .mueble').bottom <= r('.suelos').bottom && t.height < 48 && document.documentElement.scrollWidth <= innerWidth }''')
    assert n.locator('.sala').first.locator('.haz').count() > 3; mio = n.evaluate('''() => { const l = document.querySelector('.pie').getBoundingClientRect(), f = document.querySelector('.haz.de-pie').getBoundingClientRect(); return Math.abs(l.x - f.x) + Math.abs(l.width - f.width) }'''); assert mio < 2, mio
    n.click('[aria-label="Encender la luz"]'); expect(n.locator('.noche')).to_have_count(0); n.click('[aria-label="Apagar la luz"]'); expect(n.locator('.noche').first).to_be_visible(); assert n.evaluate("document.getAnimations().filter(a => a.playState === 'running').length") == 0; n.close(); print('decorar la habitación, luz y modo oscuro: bien')

def sin_conexion(b, err):
    with tempfile.TemporaryDirectory() as t:
        web = Path(shutil.copytree('dist', t + '/web')); s = enciende(web); puerto = s.server_port; U = f'http://localhost:{puerto}/'
        c = b.new_context(viewport={'width': 1280, 'height': 860}); g = c.new_page(); g.on('pageerror', lambda e: err.append(str(e)))
        lista = lambda: g.wait_for_function("navigator.serviceWorker.controller && navigator.serviceWorker.controller.state === 'activated'")
        guardado = lambda: g.evaluate("(async () => (await Promise.all((await caches.keys()).map(async n => (await (await caches.open(n)).keys()).map(r => new URL(r.url).pathname)))).flat())()")
        apaga = lambda: (s.shutdown(), s.server_close())
        g.goto(U); lista(); g.click('text=Verla con'); g.wait_for_selector('.sala')
        assert g.evaluate("fetch('/api/estado').then(r => r.json())") == {'secreto': 1}
        assert '/' in guardado() and not [x for x in guardado() if x.startswith('/api')], guardado()
        fallos = c.new_cdp_session(g).send('Page.getInstallabilityErrors')['installabilityErrors']; assert [f for f in fallos if f['errorId'] != 'in-incognito'] == [], fallos
        # Servidor apagado: se abre, con sus letras y dibujos, y la API falla en vez de contestar algo viejo
        apaga(); g.goto('about:blank'); g.goto(U + '#/obra/ej-faro/1'); expect(g.locator('.etitulo h1')).to_have_text('Faro Norte')
        g.wait_for_function("['Shrikhand', 'Albert Sans'].every(n => [...document.fonts].some(f => f.family.includes(n) && f.status === 'loaded')) && document.images.length && [...document.images].every(i => i.naturalWidth)")
        assert g.evaluate("fetch('/api/estado').then(() => 'contesta', () => 'falla')") == 'falla'
        # Versión nueva: sale a la primera, y sin conexión ya es la nueva
        i, sw = web / 'index.html', web / 'sw.js'; i.write_text(i.read_text().replace('<title>Mis cómics', '<title>Versión 2')); viejo = sw.read_text(); v = viejo.split('mis-comics-`+"')[1].split('"')[0]; sw.write_text(viejo.replace(v, 'nueva'))
        s = enciende(web, puerto); g.goto('about:blank'); g.goto(U); expect(g).to_have_title('Versión 2')
        # El navegador busca la versión nueva por su cuenta, un momento después de abrir
        for _ in range(60):
            if g.evaluate("(async () => { const r = await navigator.serviceWorker.getRegistration(); return (await caches.keys()).includes('mis-comics-nueva') && !r.installing && !r.waiting && r.active.state === 'activated' })()"): break
            g.wait_for_timeout(250)
        else: raise AssertionError('la versión nueva no se ha guardado')
        s.shutdown(); s.server_close(); g.goto('about:blank'); g.goto(U); expect(g).to_have_title('Versión 2'); expect(g.locator('.sala').first).to_be_visible(); g.wait_for_function("[...document.querySelectorAll('.mueble img')].length > 9 && [...document.querySelectorAll('.parte, .caja > img, .adorno')].every(i => i.naturalWidth)")
        c.close()
    print('web sin conexión y versión nueva: bien')

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, accept_downloads=True); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto(B); g.click('text=Añadir mi primer cómic')
    # Alta creando la caja sobre la marcha
    g.fill('input[placeholder="Absolute Martian Manhunter"]', 'Absolute Martian Manhunter'); g.click('.chicos >> text="1"'); g.click('.chicos >> text="2"'); g.click('.chicos >> text="3"'); g.click('.chicos >> text="5"'); expect(g.locator('input[placeholder="1-6, 8"]')).to_have_value('1-3, 5'); g.click('text=Más datos'); g.fill('input[placeholder="No lo sé"]', '6'); g.fill('input[placeholder="3,30"]', '3,13')
    g.select_option('label:has-text("¿Dónde lo guardas?") select', '+'); g.click('dialog >> text="Caja de cartón"'); g.fill('dialog input[placeholder^="Trastero"]', 'trastero'); g.click('dialog >> text="Crear"')
    expect(g.locator('dialog')).to_have_count(0); g.click('text=Guardar en mi colección')
    expect(g.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter'); expect(g.locator('.lista li').first).to_contain_text('Caja 1')
    print('alta y caja: bien')
    # Repetir el alta suma tomos, no duplica la serie
    g.goto(B + '#/anadir'); g.fill('input[placeholder="Absolute Martian Manhunter"]', 'absolute martian manhunter'); expect(g.locator('text=Ya la tienes')).to_be_visible(); g.fill('input[placeholder="1-6, 8"]', '4'); g.click('text=Guardar en mi colección')
    expect(g.locator('.tramo .sep p').first).to_have_text('Te falta el 6.'); print('añadir a una que ya tengo: bien')
    # Arrastrar no marca nada y encaja; no se pasa de los extremos
    quieta = lambda: g.wait_for_function('!document.activeViewTransition')
    quieta(); caja = g.locator('.carrusel').bounding_box(); y = caja['y'] + 150
    def arrastra(dx):
        x = 195; g.mouse.move(x, y); g.mouse.down()
        for i in range(1, 9): g.mouse.move(x + dx * i / 8, y); g.wait_for_timeout(16)
        g.wait_for_timeout(120); g.mouse.up(); g.wait_for_timeout(900)
    t = lambda: g.locator('.acciones h2').inner_text()
    assert t() == 'Tomo 4', t()
    arrastra(135); assert t() == 'Tomo 3', t()
    for _ in range(4): arrastra(190)
    assert t() == 'Tomo 1', t()
    for _ in range(7): arrastra(-190)
    assert t() == 'Tomo 6', t()
    expect(g.locator('.tramo .sep h2').first).to_have_text('5 de 6'); print('arrastrar el carrusel: bien')
    g.click('.acciones >> text=Ya lo tengo'); expect(g.locator('.tramo .sep h2').first).to_have_text('6 de 6'); expect(g.locator('.acciones p')).to_have_text('En Caja 1')
    g.click('.acciones >> text=Quitar'); expect(g.locator('.tramo .sep h2').first).to_have_text('5 de 6'); print('marcar y quitar: bien')
    # Tomo
    g.click('nav >> text=Tomo'); q = lambda s: (g.fill('.escribe input', s), g.keyboard.press('Enter'), g.wait_for_timeout(150), g.locator('.dice > p').last.inner_text())[-1]
    assert q('¿dónde está martian manhunter 5?') == 'Absolute Martian Manhunter 5 está en Caja 1 (trastero).'
    assert 'te falta el 6' in q('que me falta de absolute martian manhunter'); assert '3,13' in q('con 20 euros que compro'); print('preguntas a Tomo: bien')
    # Me faltan y deshacer
    g.goto(B + '#/faltan'); g.click('.numeros button'); expect(g.locator('h1')).to_have_text('No te falta ninguno'); g.click('.numeros button'); expect(g.locator('h1')).to_have_text('Te falta 1'); print('tachar y deshacer: bien')
    # Varias portadas: por nombre, por orden, cambiar a mano y avisar de la que se sustituye
    foto = lambda nombre, de: {'name': nombre, 'mimeType': 'image/webp', 'buffer': open(f'src/ejemplo/{de}.webp', 'rb').read()}
    varias = lambda *l: (g.set_input_files('.bajolomos input[type=file]', files=list(l)), expect(g.locator('.reparto li')).to_have_count(len(l)))
    elegidos = lambda: g.locator('.reparto select').evaluate_all('l => l.map(x => x.value)')
    portadas = lambda: g.evaluate("new Promise(ok => { const r = indexedDB.open('mis-comics'); r.onsuccess = () => { const q = r.result.transaction('tomos').objectStore('tomos').getAll(); q.onsuccess = () => { r.result.close(); ok(Object.fromEntries(q.result.filter(t => t.portada).map(t => [t.numero, t.portada]))) } } })")
    g.goto(B + '#/lista'); g.click('.puesto'); varias(foto('IMG_0012.webp', 'faro-1'), foto('Martian Manhunter 03.webp', 'faro-3'), foto('IMG_0013.webp', 'faro-2'))
    assert elegidos() == ['1', '3', '2'], elegidos()
    g.locator('.reparto select').first.select_option('2'); assert elegidos() == ['2', '3', '1'], elegidos(); g.locator('.reparto select').nth(1).select_option('')
    assert portadas() == {}, 'no se guarda nada antes de tiempo'
    g.click('text=Guardar 2 portadas'); expect(g.locator('dialog')).to_have_count(0); antes = portadas(); assert list(antes) == ['1', '2'] and all(x.startswith('data:image/') for x in antes.values())
    varias(foto('tomo 2.webp', 'faro-5'), foto('otra.webp', 'faro-6')); assert elegidos() == ['2', '3']; expect(g.locator('dialog .nota2')).to_have_text('Vas a cambiar la portada del tomo 2. La de ahora se pierde.')
    g.click('dialog >> text=Cerrar'); expect(g.locator('dialog')).to_have_count(0); assert portadas() == antes, 'cerrar no guarda'
    g.set_input_files('.bajolomos input[type=file]', files=[{'name': 'rota.jpg', 'mimeType': 'image/jpeg', 'buffer': b'no'}, foto('tomo 2.webp', 'faro-5')]); expect(g.locator('dialog [role=alert]')).to_contain_text('rota.jpg'); g.click('text=Guardar 1 portada'); expect(g.locator('dialog')).to_have_count(0)
    ahora = portadas(); assert list(ahora) == ['1', '2'] and ahora['1'] == antes['1'] and ahora['2'] != antes['2']; print('varias portadas: bien')
    # Sacar de la caja, copia, vaciar, recuperar
    g.goto(B); expect(g.locator('.sitio .placa')).to_have_text('Caja 15 cómics'); expect(g.locator('.caja .cara')).to_have_count(5)
    # Otro mueble, con adornos y luz; editarlo no se los quita. Los cómics van de un sitio a otro y se ven dentro
    g.click('text=Poner otro mueble >> visible=true'); g.click('dialog >> text="Librería negra"'); g.click('dialog >> text="Crear"'); expect(g.locator('dialog')).to_have_count(0); g.click('.demueble')
    g.click('button:has-text("Decorar")'); g.click('[aria-label="Balda 1, izquierda: vacío"]'); g.click('dialog >> text="Robot de hojalata"'); expect(g.locator('dialog')).to_have_count(0); g.click('[aria-label="Encima, derecha: vacío"]'); g.click('dialog >> text="Cactus"'); g.click('text=Luz en las baldas')
    g.click('[aria-label="Encima, derecha: Cactus"]'); g.click('text=Quitar el adorno'); expect(g.locator('.adorno')).to_have_count(1); g.click('text="Ya está"'); expect(g.locator('.poner')).to_have_count(0)
    g.click('text="Editar"'); g.fill('dialog label:has-text("Nombre") input', 'La negra'); g.click('dialog >> text="Guardar"'); expect(g.locator('.cabeza h1')).to_have_text('La negra'); expect(g.locator('.adorno')).to_have_count(1); expect(g.locator('.tira')).to_have_count(3)
    g.click('text=Meter cómics'); g.click('dialog >> text="Todos"'); g.click('dialog >> text=Cerrar'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.canto')).to_have_count(5)
    x = g.evaluate("[document.querySelector('.adorno').getBoundingClientRect().right, Math.min(...[...document.querySelectorAll('.canto')].map(e => e.getBoundingClientRect().left))]"); assert x[1] > x[0] - 12, x
    g.click('text="Sacar"'); expect(g.locator('text=Está vacío')).to_be_visible(); g.goto(B); expect(g.locator('.porcolocar')).to_contain_text('5 cómics sin colocar'); g.click('.porcolocar'); g.click('dialog >> text="Colocar"'); g.click('dialog >> text="Caja 1"'); expect(g.locator('text=Ya está todo en su sitio')).to_be_visible(); g.click('dialog >> text=Cerrar'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.porcolocar')).to_have_count(0); assert g.evaluate('document.documentElement.scrollWidth') <= 390
    g.click('.decaja'); g.click('button:has-text("Decorar")'); g.click('.pegatinas button'); expect(g.locator('.pegada')).to_have_count(1)
    g.goto(B); g.click('.demueble'); g.click('text="Editar"'); g.click('text=Quitar este sitio'); g.click('text=Sí, quitar'); g.wait_for_selector('.suelos'); expect(g.locator('.sitio > a')).to_have_count(1); print('muebles, adornos y cajas: bien')
    g.goto(B + '#/almacen'); g.click('.sitio > a'); g.click('text=Sacar'); expect(g.locator('text=Está vacío')).to_be_visible(); g.click('text=Meter cómics'); g.click('dialog >> text=Todos'); g.click('dialog >> text=Cerrar'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.contenido li')).to_have_count(1)
    g.goto(B + '#/ajustes')
    with g.expect_download() as dl: g.click('text=Guardar copia')
    f = dl.value.path(); datos = json.load(open(f)); assert len(datos['tomos']) >= 5 and len([t for t in datos['tomos'] if t.get('portada')]) == 2 and len(datos['sitios']) == 1
    g.evaluate("indexedDB.deleteDatabase('mis-comics')"); g.reload(); g.goto(B + '#/ajustes')
    g.set_input_files('input[type=file]', files=[{'name': 'c.json', 'mimeType': 'application/json', 'buffer': open(f, 'rb').read()}]); g.click('text="Sustituir"'); expect(g.locator('text=Copia recuperada')).to_be_visible()
    g.goto(B + '#/lista'); expect(g.locator('.puesto')).to_have_count(1); print('copia, vaciar y recuperar: bien')
    # Portadas por ISBN, con una Open Library de pega: encontrada, desconocida, sin descargar, grapa y mal escrita
    c.route('https://openlibrary.org/api/books**', lambda r: r.fulfill(json={'ISBN:9788415830320': {'title': 'Gantz 01', 'cover': {'large': 'https://covers.openlibrary.org/b/id/1-L.jpg'}}, 'ISBN:9788411015981': {'title': 'Cosplay 3', 'cover': {'large': 'https://covers.openlibrary.org/b/id/2-L.jpg'}}}, headers={'Access-Control-Allow-Origin': '*'}))
    c.route('https://covers.openlibrary.org/**', lambda r: r.fulfill(path='src/ejemplo/gatos.webp', content_type='image/webp', headers={'Access-Control-Allow-Origin': '*'}) if '/1-L' in r.request.url else r.abort())
    g.goto(B + '#/anadir'); g.fill('input[placeholder="Absolute Martian Manhunter"]', 'Gantz'); g.fill('input[placeholder="1-6, 8"]', '1-5'); g.click('text=Guardar en mi colección'); expect(g.locator('.etitulo h1')).to_have_text('Gantz')
    g.click('text=Buscar portadas por ISBN'); fila = lambda n: g.locator('.reparto li').nth(n - 1); expect(g.locator('.reparto li')).to_have_count(5); expect(fila(1)).to_contain_text('No sé su ISBN')
    for n, x in enumerate(['978-84-15830-32-0', '9788416194803', '9788411015981', '977308160000100006', '97884'], 1): fila(n).locator('input').first.fill(x)
    g.click('text=Buscar los 3 que faltan'); expect(fila(1).locator('img')).to_be_visible(); expect(fila(2)).to_contain_text('No está en Open Library'); expect(fila(3)).to_contain_text('no se ha podido descargar'); expect(fila(4)).to_contain_text('grapa'); expect(fila(5)).to_contain_text('13 cifras')
    assert g.evaluate("new Promise(ok => { const r = indexedDB.open('mis-comics'); r.onsuccess = () => { const q = r.result.transaction('tomos').objectStore('tomos').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.filter(t => t.isbn).length) } } })") == 0, 'no se guarda nada antes de tiempo'
    fila(1).get_by_text('Usar esta portada').click(); expect(g.locator('text=Guardar los ISBN')).to_be_enabled(); fila(1).get_by_text('Usar esta portada').click()
    expect(g.locator('dialog .nota2')).to_have_text('La serie no tenía portada: usará la del tomo 1.'); g.click('text=Guardar 1 portada'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.frentes img')).to_have_count(1); g.click('text=Ver los lomos'); expect(g.locator('.lomito').first).to_have_css('background-image', re.compile('data:image')); assert len(set(g.locator('.lomito').evaluate_all('l => l.map(e => getComputedStyle(e).backgroundPosition)'))) == 5, 'cada lomo, su trozo'
    g.click('text=Buscar portadas por ISBN'); expect(g.locator('.reparto li')).to_have_count(4); expect(g.locator('.reparto input').first).to_have_value('9788416194803'); g.click('dialog >> text=Cerrar'); expect(g.locator('dialog')).to_have_count(0); print('portadas por ISBN: bien')
    # Serie que sigue saliendo y sin total: se llena de uno en uno o de golpe, y cada tomo enseña su portada
    g.goto(B + '#/anadir'); g.fill('input[placeholder="Absolute Martian Manhunter"]', 'Grapas'); g.fill('input[placeholder="1-6, 8"]', '1-2'); g.click('text=Guardar en mi colección'); expect(g.locator('.etitulo h1')).to_have_text('Grapas'); pie = g.locator('.tramo .sep p').first; expect(pie).to_have_text('Sigue saliendo. El siguiente es el 3.')
    g.click('[aria-label="Tomo 3, el siguiente"]:visible >> nth=-1'); g.click('.acciones >> text=Ya lo tengo'); expect(pie).to_have_text('Sigue saliendo. El siguiente es el 4.')
    g.click('text=Añadir números'); g.fill('dialog input', 'hola'); g.click('dialog >> text="Añadir"'); expect(g.locator('dialog [role=alert]')).to_contain_text('1-6, 8'); g.fill('dialog input', '2-12'); g.click('dialog >> text="Añadir"'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.tramo .sep h2').first).to_have_text('Tienes 12'); expect(g.locator('.frentes li')).to_have_count(13)
    varias(*[foto(f'grapas {n}.webp', f'faro-{n}') for n in range(1, 7)]); g.click('text=Guardar 6 portadas'); expect(g.locator('.frentes img')).to_have_count(6); assert len(set(g.locator('.frentes img').evaluate_all('l => l.map(i => i.src)'))) == 6; print('serie que sigue saliendo: bien')
    # Formatos: el mismo título en grapa y en omnibus son dos cómics; se edita, se filtra y Tomo los distingue
    alta = lambda t, f, n: (g.goto(B + '#/anadir'), g.fill('input[placeholder="Absolute Martian Manhunter"]', t), g.select_option('label:has-text("Formato") select', f), g.fill('input[placeholder="1-6, 8"]', n))
    alta('grapas', 'grapa', '13'); expect(g.locator('label:has-text("Ya tienes ese título") select')).to_be_visible(); expect(g.locator('text=Ya la tienes')).to_be_visible(); g.click('text=Guardar en mi colección'); expect(g.locator('.etitulo')).to_contain_text('Grapa'); expect(g.locator('.tramo .sep h2').first).to_have_text('Tienes 13'); expect(g.locator('text=Buscar portadas por ISBN')).to_have_count(0)
    alta('Grapas', 'omnibus', '1'); expect(g.locator('text=Ya la tienes')).to_have_count(0); g.click('text=Guardar en mi colección'); expect(g.locator('.tramo .sep h2').first).to_have_text('Tienes 1'); expect(g.locator('.etitulo')).to_contain_text('Omnibus')
    g.click('text="Editar"'); g.select_option('dialog label:has-text("Edición") select', '+'); g.fill('dialog label:has-text("¿Qué edición?") input', 'Marvel Rara'); g.click('dialog >> text="Guardar"'); expect(g.locator('.etitulo')).to_contain_text('Marvel Rara, omnibus')
    g.goto(B + '#/lista'); g.select_option('.filtros select', 'omnibus'); expect(g.locator('.puesto')).to_have_count(1); expect(g.locator('.puesto')).to_contain_text('Marvel Rara'); g.select_option('.filtros select', 'e:Marvel Rara'); expect(g.locator('.puesto')).to_have_count(1); g.select_option('.filtros select', '')
    g.goto(B + '#/tomo'); assert 'En omnibus tienes 1 cómic' in q('¿cuántos omnibus tengo?'); print('formatos y ediciones: bien')
    # Buscar desde la portada, ver dónde está, sacarlo de la balda, moverlo, deshacer y cambiar la pared
    g.goto(B + '#/anadir'); g.fill('input[placeholder="Absolute Martian Manhunter"]', 'gan'); g.click('.parecidas >> text=Gantz'); expect(g.locator('text=Ya la tienes')).to_be_visible(); expect(g.locator('.chicos button').first).to_be_disabled(); quieta()
    g.goto(B); g.click('text=Poner otro mueble >> visible=true'); g.click('dialog >> text="Librería blanca"'); g.fill('dialog label:has-text("Nombre") input', 'La blanca'); g.click('dialog >> text="Crear"'); expect(g.locator('.tostada')).to_contain_text('La blanca'); expect(g.locator('dialog')).to_have_count(0)
    g.goto(B + '#/lista'); g.click('.puesto:has-text("Gantz")'); g.click('text=Guardar en un sitio'); g.click('dialog >> text="Todos los que tengo"'); g.click('dialog >> text="La blanca"'); expect(g.locator('.lista li').first).to_contain_text('La blanca')
    g.goto(B); quieta(); g.fill('.buscar input', 'gantz 3'); expect(g.locator('.hallados li')).to_have_count(1); expect(g.locator('.hallados')).to_contain_text('La blanca'); g.click('text=Ver dónde'); expect(g.locator('.esta')).to_have_count(5); expect(g.locator('.esta')).to_have_count(0); quieta()
    g.locator('.canto').nth(2).click(); expect(g.locator('.sacado')).to_contain_text('Tomo 3'); g.click('.sacado >> text=Mover'); g.click('dialog >> text="Caja 1"'); expect(g.locator('dialog')).to_have_count(0); expect(g.locator('.sacado')).to_have_count(0); expect(g.locator('.canto')).to_have_count(4)
    g.click('text="Sacar"'); expect(g.locator('.canto')).to_have_count(0); g.click('.tostada >> text=Deshacer'); expect(g.locator('.canto')).to_have_count(4)
    habitacion(g, b, err)
    # Al volver, la habitación sale a la misma altura
    g.set_viewport_size({'width': 390, 'height': 560}); g.evaluate('scrollTo(0, 300)'); y = g.evaluate('scrollY'); assert y > 50; g.locator('.sitio > a').first.evaluate('e => e.click()'); expect(g.locator('.vista')).to_be_visible(); quieta(); g.click('[aria-label="Volver"]'); expect(g.locator('.sala').first).to_be_visible(); quieta(); assert abs(g.evaluate('scrollY') - y) < 3, (y, g.evaluate('scrollY')); g.set_viewport_size({'width': 390, 'height': 844}); print('buscar, sacar, mover, deshacer y pared: bien')
    # Con las animaciones quitadas todo se ve y las hojas se cierran
    r = b.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); r.on('pageerror', lambda e: err.append(str(e))); r.goto(B); r.click('text=Verla con'); r.wait_for_selector('.sala'); assert r.evaluate("document.getAnimations().length") == 0; r.click('.sitio > a'); expect(r.locator('.canto').first).to_be_visible(); r.click('text=Meter cómics'); r.click('dialog >> text=Cerrar'); expect(r.locator('dialog')).to_have_count(0); r.close(); print('sin animaciones: bien')
    # Encuadre de los lomos: ratón, rueda, dos dedos y teclado, en directo
    g.goto(B + '#/ajustes'); g.click('text=Poner el ejemplo'); expect(g.locator('text=Quitar el ejemplo')).to_be_visible(); g.goto(B + '#/obra/ej-noche/1'); g.click('text=Ver los lomos'); g.wait_for_selector('.lomito'); g.wait_for_timeout(500)
    como = lambda: g.locator('.lomito').first.evaluate("e => { const s = getComputedStyle(e); return s.backgroundSize + ' / ' + s.backgroundPosition }"); medida = lambda: float(como().split('px')[0]); de_serie = como()
    def distinto(f): a = como(); f(); g.wait_for_timeout(80); assert como() != a, a
    g.click('text=Encuadrar el dibujo'); expect(g.locator('.encuadrar')).to_be_focused(); expect(g.locator('.lomito')).to_have_count(9); assert como() == de_serie, 'abrir no cambia nada'
    g.locator('.encuadrar').scroll_into_view_if_needed(); k = g.locator('.encuadrar').bounding_box(); cx, cy = k['x'] + k['width'] / 2, k['y'] + k['height'] / 2
    def raton(): g.mouse.move(cx, cy); g.mouse.down(); g.mouse.move(cx, cy + 40, steps=4); g.mouse.up()
    distinto(raton); distinto(lambda: g.keyboard.press('ArrowUp')); m = medida(); g.keyboard.press('+'); assert medida() > m; g.keyboard.press('-'); assert abs(medida() - m) < 1
    cdp = c.new_cdp_session(g); dedos = lambda tipo, d=None: cdp.send('Input.dispatchTouchEvent', {'type': tipo, 'touchPoints': [] if d is None else [{'x': cx - d, 'y': cy, 'id': 0}, {'x': cx + d, 'y': cy, 'id': 1}]})
    m = medida(); dedos('touchStart', 30); [dedos('touchMove', d) for d in (36, 44, 52, 60)]; dedos('touchEnd'); g.wait_for_timeout(80); assert 1.8 < medida() / m < 2.2, (m, medida())
    g.click('text="Cancelar"'); assert como() == de_serie, 'cancelar no guarda'
    g.click('text=Encuadrar el dibujo'); g.click('text="Ampliar"'); g.click('text="Ampliar"'); g.locator('.encuadrar').focus(); g.keyboard.press('ArrowRight'); nuevo = como(); g.click('text=Guardar encuadre'); expect(g.locator('.encuadrar')).to_have_count(0); g.reload(); g.wait_for_selector('.lomito'); assert como() == nuevo, (nuevo, como())
    g.click('text=Encuadrar el dibujo'); g.click('text=Como al principio'); assert como() == de_serie; g.click('text=Guardar encuadre'); expect(g.locator('.encuadrar')).to_have_count(0); g.reload(); g.wait_for_selector('.lomito'); assert como() == de_serie
    pc = b.new_page(viewport={'width': 1280, 'height': 860}); pc.on('pageerror', lambda e: err.append(str(e))); pc.goto(B); pc.click('text=Verla con'); pc.wait_for_selector('.sala'); pc.goto(B + '#/obra/ej-noche/1'); pc.click('text=Ver los lomos'); pc.click('text=Encuadrar el dibujo'); pc.wait_for_timeout(300); pc.locator('.encuadrar').scroll_into_view_if_needed()
    ancho = lambda: float(pc.locator('.lomito').first.evaluate('e => getComputedStyle(e).backgroundSize').split('px')[0])
    pc.locator('.encuadrar').hover(); y = pc.evaluate('scrollY'); pc.mouse.wheel(0, -100); pc.wait_for_timeout(150); assert ancho() > 1200 and pc.evaluate('scrollY') == y; pc.close(); print('encuadrar los lomos: bien')
    # Ventana baja: las portadas no se cortan al desplazar
    w = b.new_page(viewport={'width': 1200, 'height': 600}); w.goto(B); w.click('text=Verla con'); w.wait_for_selector('.sala'); w.goto(B + '#/obra/ej-faro/6'); w.wait_for_timeout(900); w.mouse.wheel(0, 300); w.wait_for_timeout(500); w.screenshot(path='/tmp/baja.png')
    sin_conexion(b, err)
    assert not err, err
    print('TODO BIEN'); b.close()
