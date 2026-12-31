"""Recorrido completo por la app. Uso: npm run build && npx vite preview, y en otra terminal: python3 pruebas.py"""
import json, re, sys
from playwright.sync_api import sync_playwright, expect
B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, accept_downloads=True); g = c.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto(B); g.click('text=Añadir mi primer cómic')
    # Alta creando la caja sobre la marcha
    g.fill('input[placeholder="Absolute Martian Manhunter"]', 'Absolute Martian Manhunter'); g.fill('input[placeholder="1-6, 8"]', '1-3, 5'); g.fill('input[placeholder="No lo sé"]', '6'); g.fill('input[placeholder="3,30"]', '3,13')
    g.select_option('label:has-text("¿Dónde lo guardas?") select', '+'); g.fill('dialog input[placeholder^="Trastero"]', 'trastero'); g.click('dialog >> text="Crear"')
    expect(g.locator('dialog')).to_have_count(0); g.click('text=Guardar en mi colección')
    expect(g.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter'); expect(g.locator('.lista li').first).to_contain_text('Caja 1')
    print('alta y caja: bien')
    # Repetir el alta suma tomos, no duplica la serie
    g.goto(B + '#/anadir'); g.fill('input[placeholder="Absolute Martian Manhunter"]', 'absolute martian manhunter'); expect(g.locator('text=Ya la tienes')).to_be_visible(); g.fill('input[placeholder="1-6, 8"]', '4'); g.click('text=Guardar en mi colección')
    expect(g.locator('.tramo .sep p').first).to_have_text('Te falta el 6.'); print('añadir a una que ya tengo: bien')
    # Arrastrar no marca nada y encaja; no se pasa de los extremos
    caja = g.locator('.carrusel').bounding_box(); y = caja['y'] + 150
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
    # Sacar de la caja, copia, vaciar, recuperar
    g.goto(B + '#/almacen'); g.click('.sitio'); g.click('text=Sacar'); expect(g.locator('text=Está vacío')).to_be_visible(); g.click('text=Meter cómics'); g.click('dialog >> text=Todos'); g.click('dialog >> text=Cerrar'); expect(g.locator('.contenido li')).to_have_count(1)
    g.goto(B + '#/ajustes')
    with g.expect_download() as dl: g.click('text=Guardar copia')
    f = dl.value.path(); datos = json.load(open(f)); assert len(datos['tomos']) >= 5 and len(datos['sitios']) == 1
    g.evaluate("indexedDB.deleteDatabase('mis-comics')"); g.reload(); g.goto(B + '#/ajustes')
    g.set_input_files('input[type=file]', files=[{'name': 'c.json', 'mimeType': 'application/json', 'buffer': open(f, 'rb').read()}]); g.click('text="Sustituir"'); expect(g.locator('text=Copia recuperada')).to_be_visible()
    g.goto(B); expect(g.locator('.puesto')).to_have_count(1); print('copia, vaciar y recuperar: bien')
    # Ventana baja: las portadas no se cortan al desplazar
    g.goto(B + '#/ajustes'); g.click('text=Poner el ejemplo'); expect(g.locator('text=Quitar el ejemplo')).to_be_visible()
    w = b.new_page(viewport={'width': 1200, 'height': 600}); w.goto(B); w.click('text=Verla con'); w.wait_for_selector('.rejilla'); w.goto(B + '#/obra/ej-faro/6'); w.wait_for_timeout(900); w.mouse.wheel(0, 300); w.wait_for_timeout(500); w.screenshot(path='/tmp/baja.png')
    assert not err, err
    print('TODO BIEN'); b.close()
