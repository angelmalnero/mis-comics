"""Adornos para las baldas. Diseños propios, sin personajes de nadie."""
from comun import *
VINILO = dict(rug=.28, barniz=.5)

def figura(traje, capa, piel, pelo, cuernos=False):
    """Muñeco cabezón de vinilo."""
    t, c, p, k, ng, bl = liso('t' + traje, traje, **VINILO), liso('c' + capa, capa, .5), liso('p' + piel, piel, **VINILO), liso('k' + pelo, pelo, **VINILO), liso('ng', '#08080a', .12), liso('bl', '#f4f1ea', .4)
    torno([(0, 0), (4.1, 0), (4.1, .5), (3.9, .7), (0, .7)], ng)
    for s in (-1, 1): bola(s * 1.05, 0, 1.3, 1, k, (1, 1.35, .75)); torno([(.85, 1.2), (.85, 2.6), (1, 3.6), (.9, 4)], t, s * .95); bola(s * 2.35, -.1, 4.6, .68, t, (1, 1, 1.9)).rotation_euler = (0, -s * .35, 0); bola(s * 2.85, -.3, 3.4, .72, k)
    torno([(0, 3.2), (1.6, 3.3), (1.75, 4.2), (1.9, 5.4), (1.5, 6.4), (0, 6.6)], t); torno([(1.72, 3.75), (1.86, 3.8), (1.86, 4.2), (1.76, 4.25)], k)
    o = caja(-2.7, 2.7, 1.5, 1.9, 1, 6.5, c, .15); o.data.vertices[0].co.x -= .9; o.data.vertices[2].co.x -= .9; o.data.vertices[4].co.x += .9; o.data.vertices[6].co.x += .9
    h = caja(-3.7, 3.7, -2.9, 2.9, 6.3, 12.3, p, 2.1); h.modifiers['b'].segments = 12; suave(h)
    a = caja(-3.8, 3.8, -2.4, 3.05, 9.6, 12.5, k, 2); a.modifiers['b'].segments = 12; suave(a); a = caja(-3.82, 3.82, -3.02, 1.5, 8.1, 9.9, k, .55); suave(a)
    for s in (-1, 1): bola(s * 1.75, -2.85, 8.9, .82, bl, (1, .35, 1)); bola(s * 1.75, -3.08, 8.9, .5, ng, (1, .35, 1))
    if cuernos:
        for s in (-1, 1): o = torno([(1, 0), (.85, 1.2), (.5, 2.4), (.03, 3.4)], bl, 0, 0, 0); o.location = (s * 2.5, -.4, 11.8); o.rotation_euler = (0, s * .45, 0)
    else: o = bola(0, -1.82, 5.2, .75, liso('oro', '#e8b23a', .3, .6), (1, .25, 1))

def heroe(): figura('#c8311f', '#1f4fa3', '#e9b48d', '#20356f')
def villano(): figura('#4b2a78', '#131216', '#79b558', '#26143f', True)
def cactus():
    torno([(0, 0), (2.9, 0), (3.1, .2), (4, 5.4), (4.4, 5.5), (4.4, 6.8), (3.9, 6.8), (3.7, 6.2), (0, 6.1)], liso('barro', '#b9603a', .8)); v = liso('verde', '#4d7a45', .55); e = liso('pua', '#f3e7c4', .5)
    r = lambda h: 2.5 * math.sqrt(max(0, 1 - ((h - 4.2) / 6.3) ** 2)); torno([(max(.02, r(h)), h + 1.2) for h in [i * .52 for i in range(21)]], v, z=5, n=120, ondas=12, amp=.09)
    for k in range(12):
        for j in range(9):
            h = 1.6 + j * .95; a = 2 * math.pi * k / 12; q = r(h) * 1.09
            for d in (-.5, 0, .5): bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.045, depth=.75, location=(q * math.cos(a) + .3 * math.cos(a + d), q * math.sin(a) + .3 * math.sin(a + d), h + 6.2), rotation=(0, math.pi / 2, a + d)); pinta(bpy.context.object, e)
    for i in range(7): a = i * .9; bola(.5 * math.cos(a), .5 * math.sin(a), 16.9, .5, liso('flor', '#e2457c', .5), (.6, .6, 1.3))
def planta():
    random.seed(3); torno([(0, 0), (3.9, 0), (4.3, .4), (4.6, 7.2), (4.2, 7.2), (4, 6.4), (0, 6.4)], liso('ceramica', '#e9e4da', .25, barniz=.6)); hoja = madera('hoja', '#1f4a2b', '#3b7440', '#9dbb6b', rug=.35, eje='x', veta=2.2, relieve=.02)
    for i in range(13):
        a, L, an = random.uniform(0, 6.28), random.uniform(11, 20), random.uniform(1, 1.5); d = random.uniform(.5, 2.6); v, c = [], []
        for j in range(15):
            t = j / 14; w = an * (math.sin(math.pi * min(1, t * .8 + .22)) ** .7) * (1 - t ** 5); g = a + t * 1.1; k = d + 3.8 * t ** 2; x, y, z = k * math.cos(a), k * math.sin(a), 5.5 + L * t
            for s in (-1, 0, 1): v.append((x - s * w * math.sin(g) + (abs(s) * .25) * math.cos(g), y + s * w * math.cos(g) + (abs(s) * .25) * math.sin(g), z))
        for j in range(14): c += [(j * 3, j * 3 + 1, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5, j * 3 + 4)]
        me = bpy.data.meshes.new('h'); me.from_pydata(v, [], c); me.update(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); s = o.modifiers.new('s', 'SUBSURF'); s.render_levels = 2; q = o.modifiers.new('g', 'SOLIDIFY'); q.thickness = .12; suave(pinta(o, hoja))
def robot():
    r, g, a, ng = liso('lata', '#b9382c', .32, .55, .4), liso('gris', '#b9bcc0', .25, .9), liso('am', '#f0b429', .3, .2), liso('ng', '#121214', .3)
    for s in (-1, 1): caja(*sorted((s * .6, s * 3)), -2.4, 1.8, 0, 1.4, g, .3); caja(*sorted((s * 1, s * 2.6)), -1, 1, 1.4, 4, r, .2); caja(*sorted((s * 4.1, s * 5.3)), -.8, .8, 4.6, 9.4, r, .3); bola(s * 4.7, 0, 4.2, .95, g); bola(s * 4.1, 0, 9, .8, g)
    caja(-3.8, 3.8, -2.2, 2.2, 4, 10.4, r, .45); caja(-2.7, 2.7, -2.5, -2, 5, 9.2, g, .2)
    for i, m in enumerate((a, liso('az', '#3f8fc4', .3), liso('ve', '#57a35a', .3))): bola(-1.6 + i * 1.6, -2.5, 6, .5, m, (1, .6, 1))
    o = torno([(0, 0), (1.2, 0), (1.3, .2), (1.2, .35), (0, .35)], liso('esfera', '#f4efe0', .3)); o.location = (0, -2.45, 7.9); o.rotation_euler = (math.pi / 2, 0, 0); o = caja(-.07, .07, -2.95, -2.85, 7.9, 8.8, ng, 0); torno([(1.1, 10.4), (1.1, 11.2)], g)
    caja(-2.9, 2.9, -2, 2, 11.1, 15.3, r, .5)
    for s in (-1, 1): bola(s * 1.3, -2, 13.6, .85, liso('ojo', '#ffe9a8', .2, emite=2.2), (1, .5, 1)); bola(s * 3.1, 0, 13.3, .8, g)
    for i in range(6): caja(-1.6 + i * .58, -1.28 + i * .58, -2.2, -1.9, 11.8, 12.5, ng, .05)
    torno([(.16, 15.2), (.14, 17.4)], g); bola(0, 0, 17.7, .5, a)
def cohete():
    cr, na, g = liso('crema', '#eee6d3', .3, barniz=.5), liso('na', '#d9562b', .3, barniz=.5), liso('g', '#8f979d', .3, .8); R = lambda h: 2.9 * math.sin(math.pi * min(1, (h + 3) / 23.5)) ** .8
    for a, b, m in ((0, 3, na), (3, 12.5, cr), (12.5, 14, na), (14, 15.5, cr), (15.5, 20.3, na)): torno([(max(.02, R(a + (b - a) * i / 8)), 3.4 + a + (b - a) * i / 8) for i in range(9)], m)
    torno([(1.9, 3.5), (1.5, 2.6), (1.9, 1.9)], g)
    for k in range(3):
        a = -math.pi / 2 + .5 + k * 2 * math.pi / 3; me = bpy.data.meshes.new('a'); p = [(2, 9.5), (4.4, 6.4), (5.6, 0), (4.5, 0), (3.6, 3.6), (1.9, 4.6)]; n = len(p)
        me.from_pydata([(x, y, z) for y in (-.22, .22) for x, z in p], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]); o = bpy.data.objects.new('a', me); bpy.context.collection.objects.link(o); o.rotation_euler = (0, 0, a); bisel(pinta(o, na), .1)
    o = torno([(0, 0), (1, 0), (1.25, .15), (1.35, -.2)], g); o.location = (0, -3.05, 12.4); o.rotation_euler = (math.pi / 2, 0, 0); bola(0, -2.85, 12.4, .95, liso('ojob', '#17324a', .05), (1, .35, 1))
def dado():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=3.4, location=(-1.6, 0, 2.75), rotation=(.66, .1, .4)); bisel(pinta(bpy.context.object, liso('dado', '#16418a', .2, barniz=1)), .12); m, bl = liso('hueso', '#efe7d2', .3, barniz=.5), liso('ng', '#15100e', .4)
    for x, y, g, l in ((3.4, -1.2, .35, 2.6), (5.9, .9, -.3, 2.4)):
        o = suave(caja(-l / 2, l / 2, -l / 2, l / 2, 0, l, m, .35)); o.location = (x, y, 0); o.rotation_euler = (0, 0, g)
        for px, pz in ((-.6, .7), (.6, 1.9), (0, 1.3)) if l > 2.5 else ((-.55, .6), (.55, .6), (-.55, 1.8), (.55, 1.8)): q = bola(0, 0, 0, .22, bl, (1, .25, 1)); q.parent = o; q.location = (px, -l / 2 - .01, pz)
def lampara():
    torno([(0, 0), (3.6, 0), (3.8, .3), (3.4, .9), (1.1, 1.8), (.75, 4), (.75, 9.6)], liso('laton', '#c99a4b', .25, .95)); torno([(5.9, 8.6), (6.1, 9), (5.7, 11.2), (4.4, 13.3), (2.3, 14.5), (.02, 14.8)], liso('opal', '#ffd9a0', .4, emite=3.2)); l = bpy.data.lights.new('p', 'POINT'); l.energy = 9000; l.color = (1, .78, .5); o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.location = (0, -2, 6.5)
def taza():
    w = liso('loza', '#1f5f6b', .2, barniz=.8); torno([(0, 0), (3.5, 0), (3.8, .3), (3.9, 8.6), (3.75, 8.9), (3.5, 8.6), (3.4, .9), (0, .8)], w); bpy.ops.mesh.primitive_torus_add(major_radius=2.3, minor_radius=.5, location=(4.4, 0, 4.6), rotation=(math.pi / 2, 0, 0)); suave(pinta(bpy.context.object, w))
    random.seed(2)
    for i, c in enumerate(('#e8b62c', '#c9372c', '#2f6fb0', '#3f8c4f', '#1b1b1d', '#e8b62c')):
        a = i * 1.05; L = random.uniform(13.5, 16.5); m = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(m); m.location = (1.3 * math.cos(a), 1.3 * math.sin(a), 1); m.rotation_euler = (.14 * -math.sin(a), .16 * math.cos(a), 0)
        for o in (torno([(.38, 0), (.38, L)], liso('l' + c, c, .3, barniz=.5), n=6), torno([(.38, L), (.14, L + 1.1)], liso('palo', '#dcb98a', .7), n=12), torno([(.14, L + 1.1), (.01, L + 1.5)], liso('ng', '#15100e', .4), n=12)): o.parent = m; [o.modifiers.remove(k) for k in list(o.modifiers)]
def globo():
    g = liso('mar', '#2b6b86', .3, barniz=.4); n, l = g.node_tree.nodes, g.node_tree.links; t, no, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'); no.inputs['Scale'].default_value = .21; no.inputs['Detail'].default_value = 7; q = r.color_ramp; q.elements[0].position = .515; q.elements[0].color = color('#2b6b86'); q.elements[1].position = .53; q.elements[1].color = color('#c9b377'); e = q.elements.new(.66); e.color = color('#7f8f52'); l.new(t.outputs['Object'], no.inputs['Vector']); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color'])
    la = liso('laton', '#c99a4b', .25, .95); bola(0, 0, 10.4, 5.6, g).rotation_euler = (0, .4, 0); torno([(0, 0), (4, 0), (4.1, .5), (3, 1.1), (.9, 1.7), (.6, 3.9)], madera('nogal', '#2a150c', '#4b2918', '#6d4026', eje='z')); bpy.ops.mesh.primitive_torus_add(major_radius=6.2, minor_radius=.22, major_segments=96, location=(0, 0, 10.4), rotation=(math.pi / 2, 0, 0)); suave(pinta(bpy.context.object, la))
def trofeo():
    o = liso('oro', '#e3ac3c', .18, 1); caja(-3, 3, -3, 3, 0, 3.4, liso('marmol', '#1c1a1d', .15, barniz=.6), .2); caja(-1.9, 1.9, -3.15, -3, .9, 2.5, o, .05); torno([(2.3, 3.4), (2.2, 3.9), (.8, 4.8), (.55, 6.2), (.95, 7), (.6, 7.6), (2.2, 8.9), (3.3, 11.4), (3.75, 14.6), (3.95, 14.8), (3.6, 14.7), (3, 11.4), (0, 9.4)], o)
    for s in (-1, 1): bpy.ops.mesh.primitive_torus_add(major_radius=1.9, minor_radius=.28, location=(s * 4, 0, 12), rotation=(math.pi / 2, 0, 0)); suave(pinta(bpy.context.object, o))

# nombre: (dibujo, medio ancho, alto)
TODOS = {'heroe': (heroe, 6, 14), 'villano': (villano, 6, 16.5), 'robot': (robot, 7, 19), 'cohete': (cohete, 7, 25), 'cactus': (cactus, 6, 19), 'planta': (planta, 9, 27), 'lampara': (lampara, 8, 16), 'globo': (globo, 8, 18), 'trofeo': (trofeo, 7.5, 16), 'taza': (taza, 8, 19.5), 'dado': (dado, 8, 7)}
if __name__ == '__main__':
    for n in sys.argv[2:] or TODOS:
        f, w, h = TODOS[n]; limpia(); luces(12); suelo(); f(); foto(f'a-{n}.png', -w, w, -1.5, h, 16, 26)
