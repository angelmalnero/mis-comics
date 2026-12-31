"""Dos navegadores (móvil y ordenador) contra un GitHub de mentira, con la app de verdad.
npm run build && npx vite preview   y   python3 pruebas_sinc.py"""
import base64, json, sys
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
LLAVE = 'llave-de-prueba'
blobs, arboles, commits, estado = {}, {}, {}, {'rama': None, 'n': 0, 'privado': True, 'vale': True}
CAB = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}

def nuevo(p):
    estado['n'] += 1
    return f"{p}{estado['n']}"

def responde(m, r, b, auth):
    if auth != f'Bearer {LLAVE}' or not estado['vale']: return 401, {}
    if r == '': return 200, {'private': estado['privado'], 'permissions': {'push': True}}
    if r == '/git/ref/heads/main': return (200, {'object': {'sha': estado['rama']}}) if estado['rama'] else (409, {})
    if r.startswith('/contents/'):
        s, t, c = nuevo('b'), nuevo('t'), nuevo('c')
        blobs[s] = base64.b64decode(b['content']).decode(); arboles[t] = {'LEEME.md': s}; commits[c] = (t, None); estado['rama'] = c
        return 201, {}
    if r == '/git/trees':
        t, a = nuevo('t'), dict(arboles[b['base_tree']])
        for x in b['tree']: s = nuevo('b'); blobs[s] = x['content']; a[x['path']] = s
        arboles[t] = a; return 201, {'sha': t}
    if r == '/git/commits':
        c = nuevo('c'); commits[c] = (b['tree'], b['parents'][0]); return 201, {'sha': c}
    if r == '/git/refs/heads/main':
        if commits[b['sha']][1] != estado['rama']: return 422, {}
        estado['rama'] = b['sha']; return 200, {}
    if r.startswith('/git/commits/'): return 200, {'tree': {'sha': commits[r[13:]][0]}}
    if r.startswith('/git/trees/'): return 200, {'tree': [{'path': p, 'sha': s, 'type': 'blob'} for p, s in arboles[r[11:]].items()]}
    if r.startswith('/git/blobs/'): return 200, blobs[r[11:]]
    return 404, {}

def maneja(ruta):
    q = ruta.request
    if q.method == 'OPTIONS': return ruta.fulfill(status=204, headers=CAB)
    r = q.url.split('/repos/yo/datos')[1].split('?')[0]
    s, d = responde(q.method, r, json.loads(q.post_data) if q.post_data else None, q.headers.get('authorization'))
    ruta.fulfill(status=s, headers=CAB, body=d if isinstance(d, str) else json.dumps(d))

def conecta(p):
    p.goto(URL + '#/ajustes')
    p.get_by_label('Repositorio').fill('https://github.com/yo/datos')
    p.get_by_label('Llave').fill(LLAVE)
    p.get_by_role('button', name='Conectar', exact=True).click()

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    movil, pc = [nav.new_context(viewport=v).new_page() for v in ({'width': 390, 'height': 844}, {'width': 1280, 'height': 860})]
    fallos = []
    for p in (movil, pc):
        p.context.route('https://api.github.com/**', maneja)
        p.on('pageerror', lambda e: fallos.append(str(e)))
        p.goto(URL)
    estado['privado'] = False
    conecta(movil); expect(movil.get_by_role('alert')).to_contain_text('rivado'); print('repositorio público, rechazado: bien')
    movil.screenshot(path='/tmp/sinc-movil.png', full_page=True)
    estado['privado'] = True
    movil.get_by_role('button', name='Conectar', exact=True).click(); expect(movil.get_by_text('Todo sincronizado')).to_be_visible()
    conecta(pc); expect(pc.get_by_text('Todo sincronizado')).to_be_visible(); print('conectar los dos: bien')
    pc.screenshot(path='/tmp/sinc-pc.png')
    # Alta en el móvil, con portada y caja; en el ordenador aparece sola, sin tocar nada
    movil.goto(URL + '#/anadir')
    movil.get_by_placeholder('Absolute Martian Manhunter').fill('Absolute Martian Manhunter'); movil.get_by_placeholder('1-6, 8').fill('1-3')
    movil.get_by_placeholder('No lo sé').fill('6')
    movil.locator('label:has-text("¿Dónde lo guardas?") select').select_option('+'); movil.locator('dialog input[placeholder^="Trastero"]').fill('trastero'); movil.locator('dialog').get_by_text('Crear', exact=True).click()
    expect(movil.locator('dialog')).to_have_count(0); movil.get_by_text('Guardar en mi colección').click(); expect(movil.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter')
    movil.wait_for_timeout(4500)
    ficha = movil.url.split('#')[1]
    pc.get_by_role('button', name='Sincronizar ahora').click(); pc.wait_for_timeout(800)
    pc.goto(URL + '#' + ficha); expect(pc.locator('.etitulo h1')).to_have_text('Absolute Martian Manhunter'); expect(pc.locator('.lista li').first).to_contain_text('Caja 1'); expect(pc.locator('.tramo .sep h2').first).to_have_text('3 de 6')
    print('del móvil al ordenador: bien')
    # Un cambio en el ordenador sube solo a los 3 s y llega al móvil en su siguiente vuelta (cada minuto)
    pc.goto(URL + '#/faltan'); pc.locator('.numeros button').first.click(); pc.wait_for_timeout(4500)
    expect(movil.locator('.tramo .sep h2').first).to_have_text('4 de 6', timeout=70_000); print('del ordenador al móvil, solo: bien')
    # Al recargar sigue conectado, y la llave no sale en la copia ni en lo subido
    movil.reload(); movil.goto(URL + '#/ajustes'); expect(movil.get_by_text('Todo sincronizado')).to_be_visible()
    assert not any(LLAVE in x for x in blobs.values()); print('la llave no se sube: bien')
    # Llave caducada: se avisa en cualquier pantalla
    estado['vale'] = False; movil.get_by_role('button', name='Sincronizar ahora').click(); movil.goto(URL + '#/'); expect(movil.locator('.problema')).to_be_visible(); movil.wait_for_timeout(1500); movil.screenshot(path='/tmp/sinc-mal.png')
    movil.locator('.problema').click(); print('aviso:', movil.locator('p.mal').inner_text())
    movil.get_by_role('button', name='Desconectar este aparato').click(); movil.get_by_role('button', name='Desconectar', exact=True).click(); expect(movil.get_by_label('Llave')).to_be_visible()
    assert not fallos, fallos; print('TODO BIEN')
    nav.close()
