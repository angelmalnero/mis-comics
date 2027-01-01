"""Cajas abiertas, vistas desde arriba y de frente, en dos capas: detrás de los cómics y delante. Y la mesa donde se apoyan."""
from comun import *
OJO, AN, AL = 150, 20, 22   # altura de la cámara, ancho y alto de la caja

def carton(nombre, c, c2):
    m = liso(nombre, c, .85); n, l = m.node_tree.nodes, m.node_tree.links; t, no, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 9; no.inputs['Roughness'].default_value = .75
    r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = color(c2); r.color_ramp.elements[1].position = .7; r.color_ramp.elements[1].color = color(c); l.new(t.outputs['Object'], no.inputs['Vector']); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color']); return m

def agujero(o, z, an=3.6, al=1.3):
    """Asa: se recorta de la pared."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=al, depth=8, location=(0, 0, z), rotation=(math.pi / 2, 0, 0)); h = bpy.context.object; bpy.ops.object.transform_apply()
    for v in h.data.vertices: v.co.x += an if v.co.x > 0 else -an
    h.hide_render = True; b = o.modifiers.new('a', 'BOOLEAN'); b.object = h; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'

CAJAS = {'carton': (36, lambda: carton('kraft', '#bb8b58', '#a87845'), .45), 'larga': (62, lambda: carton('blanca', '#efece4', '#e2ded3'), .45), 'plastico': (40, lambda: liso('plastico', '#1a1b1e', .38), .6)}
for n in [x for x in (sys.argv[2:] or CAJAS) if x in CAJAS]:
    fondo, mat, g = CAJAS[n]; limpia(); luces(30); m = mat(); X = AN / 2; suelo()
    atras = [caja(-X, -X + g, 0, fondo, 0, AL, m, .08), caja(X - g, X, 0, fondo, 0, AL, m, .08), caja(-X, X, fondo - g, fondo, 0, AL, m, .08), caja(-X + g, X - g, .5, fondo - g, .6, 1.2, m, 0)]
    f = caja(-X - .12, X + .12, -.2, g, 0, AL, m, .08); delante = [f]
    if n == 'plastico':
        for s in (-1, 1):
            for i in range(4): delante.append(caja(*sorted((s * (5.6 + i * 1.15), s * (6.1 + i * 1.15))), -.35, .1, 1.2, AL - 2.6, m, .1))
        delante += [caja(-X - .5, X + .5, -.6, g, AL - 1.6, AL, m, .2), caja(-X - .4, X + .4, -.45, g, 0, 1, m, .15)]; atras += [caja(-X - .5, -X + g, 0, fondo, AL - 1.6, AL, m, .2), caja(X - g, X + .5, 0, fondo, AL - 1.6, AL, m, .2)]
    else:
        agujero(f, AL - 4.2)
        # Solapas dobladas hacia fuera
        for s in (-1, 1): o = caja(*sorted((0, s * 7.5)), .3, fondo - .3, 0, .35, m, .05); o.location = (s * X, 0, AL); o.rotation_euler = (0, s * math.radians(62), 0); atras.append(o)
    for o in delante: o.visible_camera = False
    foto(f'{n}-detras.png', -19, 19, -3, 50, OJO, 20)
    for o in delante: o.visible_camera = True
    for o in atras: o.visible_camera = False
    bpy.data.objects.remove([o for o in bpy.data.objects if o.is_shadow_catcher][0]); foto(f'{n}-delante.png', -19, 19, -3, 50, OJO, 20)

if not sys.argv[2:] or 'mesa' in sys.argv:
    limpia(); luces(0); r = lambda e: madera('nogal', '#3a2013', '#5d3520', '#7d4c2e', rug=.35, eje=e)
    caja(-38, 38, -3, 48, -3, 0, r('x'), .3); [caja(x - 2, x + 2, y, y + 4, -44, -3, r('z'), .2) for x in (-34, 34) for y in (-1, 42)]; caja(-32, 32, 0, 2, -9, -3, r('x')); caja(-34, 34, 1, 44, -36, -34.2, r('x'))
    foto('mesa.png', -40, 40, -44, 26, 60, 14)
if not sys.argv[2:] or 'suelo' in sys.argv:
    # Tarima vista desde arriba que se repite a lo ancho; `monta.py` le da la perspectiva
    limpia(); luz(0, 0, 300, (0, 0, 0), 400, 900000); random.seed(4); m = madera('tarima', '#7a4e2b', '#a06f42', '#bd8d5c', rug=.4)
    for j in range(10):
        x = random.uniform(0, 60)
        for k in range(3):
            for rep in (-240, 0, 240): o = caja(-39.9, 39.9, 0, 11.85, -2, 0, m, .15); o.location = (x + k * 80 + rep - 120, j * 12 - 60, 0)
    c = bpy.data.cameras.new('o'); c.type = 'ORTHO'; c.ortho_scale = 240; c.clip_end = 2000; o = bpy.data.objects.new('o', c); bpy.context.collection.objects.link(o); o.location = (0, 0, 400); s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = (1680, 840); s.render.filepath = str((SALIDA / 'tarima.png').resolve())
    if BORRADOR: s.cycles.samples = 20
    bpy.ops.render.render(write_still=True)
