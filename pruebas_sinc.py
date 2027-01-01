"""Dos navegadores (móvil y ordenador) contra la API de verdad, en local.
npm run build && npx wrangler dev --var CLAVE:"una clave de prueba con eñe"   y   python3 pruebas_sinc.py"""
import sys
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8787/'
CLAVE = 'una clave de prueba con eñe'

def entra(p, clave):
    p.goto(URL + '#/ajustes')
    p.get_by_label('Contraseña').fill(clave)
    p.get_by_role('button', name='Entrar', exact=True).click()

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    movil, pc = [nav.new_context(viewport=v).new_page() for v in ({'width': 390, 'height': 844}, {'width': 1280, 'height': 860})]
    fallos = []
    for p in (movil, pc):
        p.on('pageerror', lambda e: fallos.append(str(e)))
        p.goto(URL)
    assert movil.request.get(URL + 'api/coleccion').status == 401
    entra(movil, 'otra'); expect(movil.get_by_role('alert')).to_have_text('La contraseña no es esa.'); print('contraseña mala, rechazada: bien')
    movil.screenshot(path='/tmp/sinc-movil.png')
    entra(movil, CLAVE); expect(movil.get_by_text('Todo sincronizado')).to_be_visible()
    entra(pc, CLAVE); expect(pc.get_by_text('Todo sincronizado')).to_be_visible(); print('entrar en los dos: bien')
    pc.screenshot(path='/tmp/sinc-pc.png')
    # Alta en el móvil, con portada y caja; en el ordenador aparece sola, sin tocar nada
    movil.goto(URL + '#/anadir')
    movil.get_by_placeholder('Absolute Martian Manhunter').fill('Absolute Martian Manhunter'); movil.get_by_placeholder('1-6, 8').fill('1-3')
    movil.get_by_text('Más datos').click(); movil.get_by_placeholder('No lo sé').fill('6'); movil.locator('label:has-text("Formato") select').select_option('grapa')
    movil.locator('label:has-text("¿Dónde lo guardas?") select').select_option('+'); movil.locator('dialog').get_by_text('Caja de cartón', exact=True).click(); movil.locator('dialog input[placeholder^="Trastero"]').fill('trastero'); movil.locator('dialog').get_by_text('Crear', exact=True).click()
    expect(movil.locator('dialog')).to_have_count(0); movil.get_by_text('Guardar en mi colección').click(); expect(movil.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter')
    movil.set_input_files('.bajolomos input[type=file]', files=[{'name': f'{n}.webp', 'mimeType': 'image/webp', 'buffer': open(f'src/ejemplo/faro-{n}.webp', 'rb').read()} for n in (1, 2)]); movil.get_by_text('Guardar 2 portadas').click(); expect(movil.locator('dialog')).to_have_count(0)
    # Portada de la serie y encuadre de los lomos
    movil.get_by_role('button', name='Editar').click(); movil.set_input_files('dialog input[type=file]', 'src/ejemplo/noche.webp'); expect(movil.locator('dialog .previa')).to_be_visible(); movil.locator('dialog').get_by_text('Guardar', exact=True).click(); expect(movil.locator('dialog')).to_have_count(0)
    movil.get_by_text('Ver los lomos').click(); movil.get_by_text('Encuadrar el dibujo').click(); movil.get_by_text('Ampliar', exact=True).click(); movil.get_by_text('Ampliar', exact=True).click(); movil.get_by_text('Guardar encuadre').click()
    ampliado = lambda p: p.locator('.lomito').first.evaluate("e => parseFloat(getComputedStyle(e).backgroundSize) / e.closest('.filalomos').clientWidth")
    movil.wait_for_timeout(4500); assert abs(ampliado(movil) - 1.5625) < .01, ampliado(movil)
    ficha = movil.url.split('#')[1]
    pc.get_by_role('button', name='Sincronizar ahora').click(); pc.wait_for_timeout(800)
    pc.goto(URL + '#' + ficha); expect(pc.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter'); expect(pc.locator('.etitulo')).to_contain_text('Grapa'); expect(pc.locator('.lista li').first).to_contain_text('Caja 1'); expect(pc.locator('.tramo .sep h2').first).to_have_text('3 de 6')
    expect(pc.locator('.carrusel img.portada')).to_have_count(2); assert abs(ampliado(pc) - 1.5625) < .01, ampliado(pc)
    print('del móvil al ordenador, con sus portadas y su encuadre: bien')
    # Los adornos también viajan
    pc.goto(URL); pc.locator('.sitio > a').click(); pc.get_by_role('button', name='Decorar').click(); pc.locator('.pegatinas button').first.click(); expect(pc.locator('.pegada')).to_have_count(1); pc.wait_for_timeout(4500)
    movil.goto(URL + '#/ajustes'); movil.get_by_role('button', name='Sincronizar ahora').click(); movil.wait_for_timeout(800); movil.goto(URL + '#/'); expect(movil.locator('.pegada')).to_have_count(1); movil.goto(URL + '#' + ficha); pc.goto(URL); pc.click('.rotulo >> text="Decorar"'); pc.click('.muestras >> text="Mostaza"'); pc.locator('[aria-label="En el suelo: vacío"]').first.click(); pc.click('dialog >> text="Gato dormido"'); expect(pc.locator('.gato')).to_have_count(1); pc.wait_for_timeout(4500)
    movil.goto(URL + '#/ajustes'); movil.get_by_role('button', name='Sincronizar ahora').click(); movil.wait_for_timeout(800); movil.goto(URL + '#/'); expect(movil.locator('.gato')).to_have_count(1); assert movil.evaluate("getComputedStyle(document.querySelector('.cuarto')).backgroundColor") == 'rgb(226, 185, 100)'; movil.goto(URL + '#' + ficha); print('la decoración, del ordenador al móvil: bien')
    # Un cambio en el ordenador sube solo a los 3 s y llega al móvil en su siguiente vuelta (cada minuto)
    pc.goto(URL + '#/faltan'); pc.locator('.numeros button').first.click(); pc.wait_for_timeout(4500)
    expect(movil.locator('.tramo .sep h2').first).to_have_text('4 de 6', timeout=70_000); print('del ordenador al móvil, solo: bien')
    movil.reload(); movil.goto(URL + '#/ajustes'); expect(movil.get_by_text('Todo sincronizado')).to_be_visible(); print('al recargar sigue dentro: bien')
    # Sin conexión se puede apuntar, y al volver se junta
    movil.context.set_offline(True); movil.evaluate("location.hash = '#/faltan'"); movil.locator('.numeros button:not([aria-pressed=true])').first.click(); movil.evaluate("h => location.hash = h", ficha); expect(movil.locator('.tramo .sep h2').first).to_have_text('5 de 6'); movil.wait_for_timeout(3500)
    movil.reload(); expect(movil.locator('.tramo .sep h2').first).to_have_text('5 de 6'); print('abrir sin conexión: bien')
    guardado = movil.evaluate("(async () => (await Promise.all((await caches.keys()).map(async n => (await (await caches.open(n)).keys()).map(r => r.url)))).flat())()"); assert guardado and not [x for x in guardado if '/api' in x], guardado
    movil.context.set_offline(False); movil.wait_for_timeout(2000)
    pc.goto(URL + '#/ajustes'); pc.get_by_role('button', name='Sincronizar ahora').click(); pc.wait_for_timeout(800); pc.goto(URL + '#' + ficha); expect(pc.locator('.tramo .sep h2').first).to_have_text('5 de 6'); print('apuntar sin conexión: bien')
    # Si la contraseña cambia se avisa en cualquier pantalla
    movil.context.route('**/api/**', lambda r: r.fulfill(status=401, body='{}')); movil.goto(URL + '#/ajustes'); movil.get_by_role('button', name='Sincronizar ahora').click(); movil.goto(URL + '#/'); expect(movil.locator('.problema')).to_be_visible()
    movil.locator('.problema').click(); print('aviso:', movil.locator('p.mal').inner_text())
    movil.get_by_role('button', name='Desconectar este aparato').click(); movil.get_by_role('button', name='Desconectar', exact=True).click(); expect(movil.get_by_label('Contraseña')).to_be_visible()
    assert not fallos, fallos; print('TODO BIEN')
    nav.close()
