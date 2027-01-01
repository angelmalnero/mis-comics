"""Cosas para la habitación: la pared, el suelo, el techo y las alfombras. Diseños propios, sin personajes de nadie.
Uso: sala.py renders [nombres…]. Necesita fonttools y brotli para la letra del cartel."""
from comun import *
import adornos
from mathutils import Vector
AQUI = Path(__file__).parent

def tubo(pts, r, m, cerrado=False, n=4):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = n; c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cerrado
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def curva(p0, p1, p2, n=16): return [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c for a, b, c in zip(p0, p1, p2)) for t in [i / n for i in range(n + 1)]]
def plancha(pts, y0, y1, m, r=.3):
    """Un dibujo plano (x, z) con grosor."""
    n = len(pts); me = bpy.data.meshes.new('p'); me.from_pydata([(x, y, z) for y in (y0, y1) for x, z in pts], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    me.update(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); pinta(o, m); return bisel(o, r) if r else o
def tela(nombre, c, grano=2.2, fuerza=.5, rug=.9):
    m = liso(nombre, c, rug); n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Sheen Weight'].default_value = .35; t, x, u = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump')
    x.inputs['Scale'].default_value = grano; x.inputs['Detail'].default_value = 6; u.inputs['Strength'].default_value = fuerza; u.inputs['Distance'].default_value = .3; l.new(t.outputs['Object'], x.inputs['Vector']); l.new(x.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal']); return m
def imagen(nombre, im, rug=.5, emite=0):
    f = SALIDA / f'_{nombre}.png'; im.save(f); m = bpy.data.materials.new(nombre); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(f.resolve())); t.interpolation = 'Closest' if emite else 'Linear'
    l.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug
    if emite: l.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emite
    return m
def lamina(p, m):
    """Cuadrilátero con la imagen entera: abajo izquierda, abajo derecha, arriba derecha, arriba izquierda."""
    me = bpy.data.meshes.new('l'); me.from_pydata(p, [], [(0, 1, 2, 3)]); u = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = c
    me.update(); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); return pinta(o, m)
def cojin(x0, x1, y0, y1, z0, z1, m, r): o = caja(x0, x1, y0, y1, z0, z1, m, r); o.modifiers['b'].segments = 10; return suave(o)
def latón(): return liso('laton', '#c99a4b', .28, .95)
def negro(): return liso('negro', '#141214', .42)

# ---- suelo
def butaca():
    t = tela('terciopelo', '#1d6270', .8, .25, .75); p = madera('pata', '#6b4426', '#94653c', '#b98a58', eje='z')
    for x in (-25, 25):
        for y in (4, 48): o = torno([(1.9, 14), (1.1, 0)], p, x, y); o.rotation_euler = (0, 0, 0)
    cojin(-31, 31, 2, 52, 12, 24, t, 5); cojin(-22, 22, -1, 44, 23, 38, t, 6.5)
    for s in (-1, 1): cojin(*sorted((s * 21, s * 35)), 1, 54, 13, 51, t, 6.5)
    o = cojin(-27, 27, 0, 15, 0, 54, t, 7); o.location = (0, 40, 30); o.rotation_euler = (math.radians(-10), 0, 0)
    for x in (-13, 0, 13):
        for z in (54, 66): bola(x, 37.2 + (z - 54) * .18, z, 1.05, t, (1, .5, 1))
    o = cojin(-13, 13, -3.5, 3.5, 0, 24, tela('mostaza', '#dda32f', 1.4, .5), 3.4); o.location = (9, 31, 37); o.rotation_euler = (math.radians(-16), math.radians(11), 0)
def pie():
    l = latón(); torno([(0, 0), (13, 0), (13.4, .6), (12.8, 1.5), (1.4, 2.2), (.02, 2.2)], negro()); torno([(.85, 2), (.85, 84)], l, n=24)
    torno([(17, 76), (11.5, 104), (11.1, 104), (16.6, 76)], liso('pantalla', '#ffdca6', .8, emite=1.35)); torno([(17.1, 75.8), (17.1, 76.8)], l); torno([(11.5, 103.4), (11.5, 104.2)], l)
    a = bpy.data.lights.new('b', 'POINT'); a.energy = 42000; a.color = (1, .74, .42); a.shadow_soft_size = 7; o = bpy.data.objects.new('b', a); bpy.context.collection.objects.link(o); o.location = (0, 0, 72)
    tubo([(6, -9, 76), (6, -9, 63)], .16, l); bola(6, -9, 62.5, .9, l)
def ficus():
    random.seed(8); m = madera('mimbre', '#8a6337', '#b98d58', '#dcb987', rug=.7, eje='z', veta=2.5, relieve=.6)
    torno([(0, 0), (13, 0), (15.5, 4), (17, 13), (16.3, 22), (15.2, 26), (14.3, 26), (14.5, 22), (0, 21)], m)
    for z in range(1, 26, 2): k = [(z0, r) for z0, r in ((0, 13.2), (4, 15.7), (13, 17.2), (22, 16.5), (26, 15.3))]; i = max(j for j in range(4) if k[j][0] <= z); r = k[i][1] + (k[i + 1][1] - k[i][1]) * (z - k[i][0]) / (k[i + 1][0] - k[i][0]); tubo([(r * math.cos(a), r * math.sin(a), z) for a in [q * math.pi / 30 for q in range(60)]], .8, m, True, 2)
    h = madera('hojon', '#173d26', '#2c6a3b', '#6fa554', rug=.25, eje='x', veta=.8, relieve=.02); t = liso('tallo', '#4c7a3e', .5)
    for i in range(17):
        a = i * 2.399 + .4; L = random.uniform(13, 30) * (1.1 - i * .02); z = 42 + i * 3.2; c = curva((0, 0, 22), (L * .25 * math.cos(a), L * .25 * math.sin(a), z), (L * math.cos(a), L * math.sin(a) * .8, z + random.uniform(-4, 4))); tubo(c, .42, t)
        e = Vector(c[-1]); d = Vector((math.cos(a), math.sin(a) * .8, -.45)).normalized(); w = d.cross(Vector((0, 0, 1))).normalized(); u = w.cross(d); g = random.uniform(17, 23); an = g * .36; v, f = [], []
        for j in range(15):
            q = j / 14; k = an * math.sin(math.pi * min(1, q ** .62)) ** .8 * (1 - q ** 6); p = e + d * g * q - Vector((0, 0, 1)) * g * .35 * q * q
            for s in (-1, -.5, 0, .5, 1): v.append(p + w * k * s + u * abs(s) * k * .32)
        for j in range(14):
            for s in range(4): f.append((j * 5 + s, j * 5 + s + 1, j * 5 + s + 6, j * 5 + s + 5))
        me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); q = o.modifiers.new('s', 'SUBSURF'); q.render_levels = 1; q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = .18; suave(pinta(o, h))
def recreativa():
    from PIL import Image, ImageDraw
    r, a, n = liso('rojo', '#8c0a22', .3, barniz=.5), liso('amarillo', '#ffb000', .35), negro(); perfil = [(0, 0), (44, 0), (44, 108), (4, 108), (4, 93), (11, 91), (15, 60), (-4, 51), (-4, 45), (0, 43)]
    for s in (-1, 1):
        for k, (m, d) in enumerate(((r, 0), (a, .25))):
            p = perfil if not k else [(3, 4), (8, 4), (8, 40), (20, 62), (16, 92), (40, 102), (40, 105), (9, 97), (15, 62), (3, 42)]
            o = plancha(p, 0, 2.4 if not k else .3, m, .5 if not k else 0); o.rotation_euler = (0, 0, math.pi / 2); o.location = (s * 27 + (1.2 if s < 0 else 1.2) + (s * d if k else 0), 0, 0)
    caja(-26, 26, 1.5, 42, 2, 43, n, 0); caja(-26, 26, 5, 42, 92.5, 106, n, 0); caja(-26, 26, 17, 42, 43, 93, n, 0); caja(-20, 20, .9, 1.6, 9, 36, r, .4); caja(-6, 6, .2, 1, 17, 30, liso('acero', '#8d979d', .3, .9), .4)
    for x in (-2.8, 2.8): caja(x - 1.6, x + 1.6, -.2, .4, 22, 28, liso('ranura', '#ffb13b', .3, emite=1.6), .2)
    im = Image.new('RGB', (96, 72), '#0b1030'); d = ImageDraw.Draw(im); random.seed(4)
    for _ in range(46): x, y = random.randrange(96), random.randrange(72); im.putpixel((x, y), (190, 205, 255))
    bicho = ['..#..#..', '.######.', '##.##.##', '########', '#.#..#.#']
    for f, c in enumerate(('#ff5d73', '#ffc62e', '#5fd6c9')):
        for k in range(6):
            for j, l in enumerate(bicho):
                for i, q in enumerate(l):
                    if q == '#': im.putpixel((12 + k * 13 + i, 9 + f * 10 + j), tuple(int(c[z:z + 2], 16) for z in (1, 3, 5)))
    d.polygon([(48, 54), (43, 63), (53, 63)], fill='#ffffff'); d.rectangle((47, 42, 48, 48), fill='#ffc62e'); d.rectangle((4, 2, 30, 4), fill='#ff5d73'); d.rectangle((70, 2, 90, 4), fill='#5fd6c9')
    lamina([(-22, 14.6, 62), (22, 14.6, 62), (22, 11.2, 89), (-22, 11.2, 89)], imagen('juego', im, .2, 1.5))
    for x in (-24, 24): o = caja(x - 2, x + 2, -1, 1, 0, 31, n, .3); o.location = (0, 14.4, 60.5); o.rotation_euler = (math.radians(7), 0, 0)
    im = Image.new('RGB', (260, 62), '#ffc62e'); d = ImageDraw.Draw(im)
    for i in range(26): z = i * math.pi / 13; d.polygon([(130, 31), (130 + 400 * math.cos(z), 31 + 400 * math.sin(z)), (130 + 400 * math.cos(z + .12), 31 + 400 * math.sin(z + .12))], fill='#ff8f3a')
    from PIL import ImageFont
    f = ImageFont.truetype(str(letra()), 46); d.text((130, 30), 'Turbo', font=f, fill='#a81c35', anchor='mm', stroke_width=4, stroke_fill='#ffffff')
    lamina([(-25.5, 4.6, 94), (25.5, 4.6, 94), (25.5, 4.6, 107), (-25.5, 4.6, 107)], imagen('rotulo', im.resize((1040, 248), Image.LANCZOS), .3, 1.1))
    o = caja(-26, 26, 0, 21, -1.2, 0, n, .2); o.location = (0, -4, 51.5); o.rotation_euler = (math.radians(25), 0, 0)
    torno([(.5, 0), (.5, 6)], liso('acero', '#8d979d', .3, .9), -14, 5, 55.5); bola(-14, 5, 62.5, 2.1, r)
    for i in range(6): o = torno([(0, 1.1), (1.6, 1.1), (1.9, .5), (2, 0)], a if i % 2 else liso('azul', '#2f6fb0', .3, barniz=.5)); o.location = (2 + (i % 3) * 6, 2.5 + (i // 3) * 6, 54.6 + (i // 3) * 2.8); o.rotation_euler = (math.radians(25), 0, 0)
def puf():
    t = tela('punto', '#b02a40', 1, .6); o = bola(0, 24, 15, 25, t, (1, .95, .62)); o.modifiers.new('s', 'SUBSURF')
    for i in range(24): a = i * math.pi / 12; tubo([(25.1 * math.sin(f) * math.cos(a), 24 + 23.9 * math.sin(f) * math.sin(a), 15 + 15.6 * math.cos(f)) for f in [.14 + j * .16 for j in range(18)]], .75, t, n=2)
    bola(0, 24, 30.3, 2.1, t, (1, 1, .5))
def gato():
    c = tela('cojin', '#33507e', 1.2, .5); o = cojin(-21, 21, -2, 34, 0, 9, c, 4.4); tubo([(x, y, 4.5) for x, y in ((-20.5, 1.5), (20.5, 1.5), (20.5, 33), (-20.5, 33))], .5, c, True)
    n, b = tela('pelo', '#d9802f', 3, .8, 1), tela('panza', '#f6e6d2', 3, .8, 1); oj = liso('linea', '#3a1b10', .6)
    bola(3, 17, 14, 11.5, n, (1.18, .95, .72)); bola(8, 12, 14, 8.2, n, (1, .9, .8)); bola(-9.5, 7, 13.2, 6.3, n, (1.08, .95, .88)); bola(-10, 2.2, 11.4, 2.9, b, (1.25, .6, .75))
    for s in (-1, 1): o = torno([(2.5, 0), (1.5, 2.4), (.05, 4.4)], n, n=20); o.location = (-9.5 + s * 3.9, 7, 17.2); o.rotation_euler = (0, s * .38, 0); o.scale = (1, .55, 1); o = torno([(1.5, 0), (.9, 1.6), (.05, 3)], liso('rosa', '#e9a08f', .8), n=20); o.location = (-9.5 + s * 3.9, 5.9, 17.5); o.rotation_euler = (0, s * .38, 0); o.scale = (1, .4, 1)
    for s in (-1, 1): tubo(curva((-9.7 + s * 1.5, 1.35, 14.1), (-9.7 + s * 2.8, 1.1, 12.7), (-9.7 + s * 4.1, 2, 14.2)), .2, oj)
    bola(-10, .6, 12.3, .62, liso('rosa', '#e9a08f', .8), (1.2, .7, .8))
    for s in (-1, 1): [tubo([(-10 + s * 2, .9, 11.4 + k * .5), (-10 + s * 8, .2, 11 + k * 1.2)], .06, b) for k in (-1, 0, 1)]
    for k, (x, z) in enumerate(((1, 21.6), (6, 22), (11, 20.8))): tubo([(x + math.sin(q) * .6, 17 - 11.6 * math.sin(q) * (.9 - k * .05), 14 + (z - 14) * math.cos(q)) for q in [i * .1 for i in range(-2, 11)]], .75, tela('raya', '#a8541b', 3, .8, 1))
    tubo(curva((15, 12, 12), (15, -2, 9.5), (-3, 1.2, 10.2), 24), 2, n); bola(-3.4, 1.2, 10.2, 2.1, b); bola(-4, 2, 9.9, 2.3, b, (1.4, .8, .7))
def mesa():
    m = madera('roble', '#8a5f38', '#b98a58', '#d6ad7c', eje='x'); torno([(0, 40), (23, 40), (23.5, 40.6), (23.5, 41.8), (23, 42.4), (0, 42.4)], m, y=24)
    for a in (-2.2, -.94, 1.57): tubo([(9 * math.cos(a), 24 + 9 * math.sin(a), 40), (19 * math.cos(a), 24 + 19 * math.sin(a), .8)], 1.3, madera('roble', '#8a5f38', '#b98a58', '#d6ad7c', eje='z'))
    random.seed(5); z = 42.4
    for c, g in (('#1737a8', 1.6), ('#a81c35', 2.4), ('#ffc62e', 1.2), ('#0b5f6c', 2.9), ('#5d1c86', 1.8)): o = caja(-8.5, 8.5, -12.5, 12.5, 0, g, liso('k' + c, c, .35, barniz=.4), .08); caja(-8.2, 8.7, -12.2, 12.2, .2, g - .2, liso('papel', '#efe6d2', .9), 0).parent = o; o.location = (-7 + random.uniform(-.8, .8), 22, z); o.rotation_euler = (0, 0, random.uniform(-.14, .14)); z += g + .05
    w = liso('loza', '#f0ebe2', .2, barniz=.8); torno([(0, 0), (3.2, 0), (3.9, 1), (4.1, 8), (3.8, 8), (3.6, 1.4), (0, 1.2)], w, 12, 16, 42.4); tubo([(16 + 2.6 * math.sin(a), 16, 46.6 + 2.6 * math.cos(a)) for a in [i * math.pi / 12 for i in range(13)]], .55, w); torno([(0, 6.9), (3.7, 6.9)], liso('cafe', '#2a130a', .15), 12, 16, 42.4)

# ---- pared
def ventana():
    b = liso('blanco', '#efece6', .45); X, Z = 25, 66
    for x0, x1, z0, z1, f in ((-X, -X + 4, 4, Z, 0), (X - 4, X, 4, Z, 0), (-X + .1, X - .1, Z - 4, Z - .1, .25), (-X + .1, X - .1, 4, 8, .25), (-1.2, 1.2, 8, Z - 4, 1), (-X + 4, X - 4, 40, 42, 1.3)): caja(x0, x1, -3 + f, 4, z0, z1, b, .4)
    caja(-X - 3, X + 3, -8, 4, 1.4, 4.4, b, .5); t = tela('cortina', '#e9dfd0', .6, .3)
    for s in (-1, 1):
        v, f, n = [], [], 60
        for j, z in enumerate((70.5, 50, 30, 9)):
            for i in range(n + 1): q = i / n; v.append((s * (X + 5 - q * 13 * (1 - j * .09)), -6.5 + 1.5 * math.sin(q * 30 + j * .25), z))
        for j in range(3): f += [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for i in range(n)]
        me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = .25; suave(pinta(o, t))
    tubo([(-X - 8, -6.5, 71), (X + 8, -6.5, 71)], .8, latón())
    for s in (-1, 1): bola(s * (X + 8.5), -6.5, 71, 1.7, latón())
def cuadro():
    m = negro(); X, Z = 17, 46
    for p in ((-X, X, 0, 2), (-X, X, Z - 2, Z), (-X, -X + 2, 1.8, Z - 1.8), (X - 2, X, 1.8, Z - 1.8)): caja(p[0], p[1], -2.2, 1.5, p[2], p[3], m, .25)
    b = liso('paspartu', '#f6f3ec', .9); x, z = 11, 6.5
    for p in ((-X + 2, X - 2, 2, z), (-X + 2, X - 2, Z - z, Z - 2), (-X + 2, -x, z, Z - z), (x, X - 2, z, Z - z)): caja(p[0], p[1], 0, .8, p[2], p[3], b, .06)
def reloj():
    def gira(o): o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 1.5, 15); return o
    gira(torno([(0, 0), (14, 0), (14.5, .5), (14.5, 3.6), (13.9, 4.2), (13.2, 3.8), (13.1, 2.2), (12.9, 1), (0, 1)], liso('rojo', '#8c0a22', .3, barniz=.6))); gira(torno([(0, 2.6), (13, 2.6), (13, 2.5)], liso('esfera', '#f8f4ea', .6)))
    for i in range(12): a = i * math.pi / 6; r, l = 11.2, 1.3 if i % 3 else 2.2; o = caja(-.28 if i % 3 else -.5, .28 if i % 3 else .5, -.15, .15, -l / 2, l / 2, negro(), 0); o.location = (r * math.sin(a), -1.2, 15 + r * math.cos(a)); o.rotation_euler = (0, a, 0)
def neon():
    for c, e, pts, cer in (('#ff1a55', 1.9, [(-3, 33), (-13, 16), (-3.5, 16), (-8, 2), (11, 21), (1.5, 21), (8, 33)], True), ('#12b4ff', 1.7, [(20 * math.cos(a), 17.5 + 16.5 * math.sin(a)) for a in [-.5 - i * .09 for i in range(28)]], False), ('#12b4ff', 1.7, [(20 * math.cos(a), 17.5 + 16.5 * math.sin(a)) for a in [2.64 - i * .09 for i in range(28)]], False)):
        q = []
        if cer:  # esquinas redondeadas
            for i, p in enumerate(pts): a, b = Vector(pts[i - 1]), Vector(pts[(i + 1) % len(pts)]); p = Vector(p); q += [tuple(z) for z in [p + (a - p).normalized() * 1.5 * (1 - t) ** 2 + (b - p).normalized() * 1.5 * t ** 2 for t in (0, .25, .5, .75, 1)]]
        else: q = pts
        tubo([(x, -2.5, z) for x, z in q], .75, liso('gas' + c, c, .3, emite=e), cer); tubo([(x, -2.5, z) for x, z in q], .95, liso('tubo', '#ffffff', .05), cer).hide_render = True
        for x, z in q[::9]: torno([(.35, 0), (.35, 3)], negro(), 0, 0, 0, 12).matrix_world = __import__('mathutils').Matrix.Translation((x, 1, z)) @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'X')
def letra():
    f = SALIDA / '_letra.ttf'
    if not f.exists():
        from fontTools.ttLib import TTFont
        t = TTFont(AQUI.parent / 'node_modules/@fontsource/shrikhand/files/shrikhand-latin-400-normal.woff2'); t.flavor = None; t.save(f)
    return f
def pum():
    n = 15; random.seed(11); p = lambda k, e=0: [((r + e) * 1.34 * math.cos(a), 18 + (r + e) * .92 * math.sin(a)) for i in range(2 * n) for a, r in [(i * math.pi / n + .1, (19 + random.uniform(-1.6, 1.6) if i % 2 else 12.6) * k)]]
    plancha(p(1)[::-1], -1, 2, liso('rojo', '#8c0a22', .35, barniz=.4), .25); random.seed(11); plancha(p(.87)[::-1], -2.6, -1, liso('am', '#ffae00', .35, barniz=.4), .25)
    for y, m, g, e in ((-3.1, liso('blanco', '#ffffff', .4), .7, .6), (-4.6, liso('rojo', '#8c0a22', .35, barniz=.4), 0, .8)):
        c = bpy.data.curves.new('pum', 'FONT'); c.body = '¡PUM!'; c.font = bpy.data.fonts.load(str(letra().resolve())); c.size = 13.5; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = e; c.offset = g; c.bevel_depth = .06; o = bpy.data.objects.new('pum', c); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.location = (0, y, 17.6); o.rotation_euler = (math.pi / 2, math.radians(-6), 0)

# ---- techo: se repiten cada 80 cm sin que se note la costura
def cae(x, hondo): return -1.5 - hondo * (1 - ((x % 40 - 20) / 20) ** 2)
def guirnalda():
    tubo([(x, 0, cae(x, 7)) for x in range(-44, 45)], .22, negro()); g = liso('casquillo', '#1b1719', .5)
    for x in range(-35, 40, 10): z = cae(x, 7); torno([(.75, 0), (.75, -1.9), (.6, -2)], g, x, 0, z, 20); bola(x, 0, z - 3.5, 1.55, liso('luz', '#ffb54a', .2, emite=2.4), (1, 1, 1.25))
def banderines():
    tubo([(x, 0, cae(x, 5)) for x in range(-44, 45)], .25, liso('cuerda', '#efe6d8', .9))
    for i, c in enumerate(('#97102a', '#ffb000', '#135260', '#f4efe6') * 2): x = -35 + i * 10; a, b = cae(x - 4.3, 5), cae(x + 4.3, 5); plancha([(x - 4.3, a), (x, (a + b) / 2 - 12), (x + 4.3, b)], -.15, .15, tela('b' + c, c, 2, .4), 0)
def focos():
    caja(-44, 44, -1, 1, -2.2, 0, negro(), 0); n = negro()
    for x in (-20, 20):
        torno([(.5, -2), (.5, -5)], n, x); o = torno([(0, 5), (2.4, 5), (2.9, 4.4), (3.1, -4), (2.7, -4), (2.6, 3)], n); o.location = (x, -1, -9); o.rotation_euler = (math.radians(-28), math.radians(10), 0); o = torno([(0, 0), (2.6, 0)], liso('luzf', '#ffd08a', .2, emite=3)); o.location = (x - .6, -2.7, -12.2); o.rotation_euler = (math.radians(-28), math.radians(10), 0)

# ---- alfombras: lo que se ve de ellas delante de los muebles
def alfombra(cual):
    from PIL import Image, ImageDraw; import numpy as np
    W, H = 1400, 420; im = Image.new('RGB', (W, H), {'persa': '#7c1a2c', 'rayas': '#efe6d6', 'vinetas': '#ffc62e'}[cual]); d = ImageDraw.Draw(im)
    if cual == 'rayas':
        for i, x in enumerate(range(40, W, 110)): d.rectangle((x, 0, x + (62 if i % 2 else 26), H), fill=('#1d6270', '#a81c35')[i % 2])
    elif cual == 'persa':
        for k, c in ((18, '#e2bd7c'), (26, '#1c2f4e'), (74, '#e2bd7c'), (82, '#8e2136')): d.rectangle((k, k, W - k, H - k), fill=c)
        for i in range(34): x = 50 + i * (W - 100) / 33; [d.regular_polygon((x, y, 15), 4, 45, fill='#e2bd7c') for y in (50, H - 50)]; [d.regular_polygon((x, y, 7), 4, 45, fill='#7c1a2c') for y in (50, H - 50)]
        for i in range(7): y = 50 + i * (H - 100) / 6; [d.regular_polygon((x, y, 15), 4, 45, fill='#e2bd7c') for x in (50, W - 50)]
        for i in range(5):
            x = W / 2 + (i - 2) * 245
            for r, c in ((112, '#e2bd7c'), (101, '#1c2f4e'), (66, '#c98e4a'), (56, '#7c1a2c'), (25, '#e2bd7c')): d.polygon([(x - r, H / 2), (x, H / 2 - r), (x + r, H / 2), (x, H / 2 + r)], fill=c)
    else:
        for y in range(0, H + 30, 34):
            for x in range(0, W + 30, 34): r = 15 * (1 - abs(x - W / 2) / W * 1.5); xx = x + (17 if y // 34 % 2 else 0); d.ellipse((xx - r, y - r, xx + r, y + r), fill='#f0862b')
        pts = [(W / 2 + (560 if i % 2 else 360) * math.cos(i * math.pi / 14), H / 2 + (205 if i % 2 else 128) * math.sin(i * math.pi / 14)) for i in range(28)]; d.polygon(pts, fill='#a81c35'); d.polygon([(W / 2 + (x - W / 2) * .84, H / 2 + (y - H / 2) * .84) for x, y in pts], fill='#ffffff')
        d.rectangle((0, 0, W - 1, H - 1), outline='#25121a', width=16)
    m = imagen('tapiz' + cual, im, .95); n, l = m.node_tree.nodes, m.node_tree.links; x, u, t = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'), n.new('ShaderNodeTexCoord'); x.inputs['Scale'].default_value = 1.6; x.inputs['Detail'].default_value = 8; u.inputs['Strength'].default_value = .9; u.inputs['Distance'].default_value = .5; l.new(t.outputs['Object'], x.inputs['Vector']); l.new(x.outputs[0], u.inputs['Height']); l.new(u.outputs[0], n['Principled BSDF'].inputs['Normal'])
    A, c0, c1 = 66, -50, -13; lamina([(-A, c0, 1), (A, c0, 1), (A, c1, 1), (-A, c1, 1)], m); caja(-A, A, c0, c1, 0, .9, liso('canto', '#3a2a24', .9), .1)
    if cual != 'vinetas':
        for s in (-1, 1): [tubo([(s * A, y, .7), (s * (A + 3.4), y + random.uniform(-.3, .3), .2)], .22, liso('fleco', '#efe3c8', .9), n=1) for y in [c0 + .6 + i * .9 for i in range(41)]]

def fondo():
    """La pared, solo para recoger la sombra."""
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 1.9, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.is_shadow_catcher = True
# nombre: (dibujo, medio ancho, alto, dónde). Las medidas, también en src/lib/salas.ts
TODOS = {'butaca': (butaca, 40, 86, 's'), 'pie': (pie, 20, 106, 's'), 'ficus': (ficus, 44, 100, 's'), 'recreativa': (recreativa, 34, 111, 's'), 'puf': (puf, 30, 35, 's'), 'gato': (gato, 25, 27, 's'), 'mesa': (mesa, 28, 56, 's'),
  'ventana': (ventana, 38, 75, 'p'), 'cuadro': (cuadro, 20, 49, 'p'), 'reloj': (reloj, 17, 32, 'p'), 'neon': (neon, 25, 38, 'p'), 'pum': (pum, 29, 38, 'p'),
  'guirnalda': (guirnalda, 40, 15, 't'), 'banderines': (banderines, 40, 19, 't'), 'focos': (focos, 40, 16, 't'),
  **{'alfombra-' + k: ((lambda k=k: alfombra(k)), 92, 17, 'a') for k in ('persa', 'rayas', 'vinetas')}}
if __name__ == '__main__':
    SALIDA.mkdir(exist_ok=True)
    for n in sys.argv[2:] or [*TODOS, 'gigante']:
        limpia()
        if n == 'gigante': luces(12); suelo(); adornos.heroe(); foto('s-gigante.png', -6, 6, -1.5, 14, 16, 60); continue
        f, w, h, d = TODOS[n]
        if d == 's': luces(h * .6); suelo(); f(); foto(f's-{n}.png', -w, w, -6, h, 55, 9)
        elif d == 'p': luces(h / 2); fondo(); f(); foto(f's-{n}.png', -w, w, -4, h, h / 2, 12)
        elif d == 't': luces(0); f(); foto(f's-{n}.png', -w, w, -h, 0, -40, 10)
        else: luces(20); suelo(); f(); foto(f's-{n}.png', -w, w, -17, 0, 55, 9)
