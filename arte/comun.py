"""Lo común de los renders: materiales, luces y cámara. Medidas en centímetros; x a la derecha, y hacia el fondo, z arriba.
La cámara mira siempre de frente, así que todo plano que mira al usuario sale como un rectángulo exacto y la app puede poner los cómics encima."""
import bpy, math, os, random, sys
from pathlib import Path
SALIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('renders')
BORRADOR = bool(os.environ.get('BORRADOR'))  # para probar: pequeño y con grano
D = 230  # distancia de la cámara al plano frontal (y = 0)
M = {}

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = 0.35
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.95, .97, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55

def luz(x, y, z, hacia, lado, fuerza, color=(1, .95, .88)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = lado; l.energy = fuerza; l.color = color; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = (x, y, z)
    from mathutils import Vector
    o.rotation_euler = (Vector(hacia) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); return o

def luces(z=0): luz(-130, -210, z + 190, (0, 10, z), 150, 620000); luz(190, -190, z + 40, (0, 10, z), 160, 130000, (.85, .92, 1))

def color(h):
    f = lambda c: (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4); return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)

def liso(nombre, c, rug=.5, metal=0, barniz=0, emite=0):
    if nombre in M: return M[nombre]
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = color(c); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = barniz
    if emite: b.inputs['Emission Color'].default_value = color(c); b.inputs['Emission Strength'].default_value = emite
    M[nombre] = m; return m

def madera(nombre, oscuro, medio, claro, rug=.45, eje='x', veta=1, relieve=.12):
    """Veta estirada a lo largo del eje de la tabla."""
    k = nombre + eje
    if k in M: return M[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = rug
    t, mp, a, f, r, mx, bu = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'), n.new('ShaderNodeMath'), n.new('ShaderNodeBump')
    e = {'x': (.035, .5, .5), 'z': (.5, .5, .035), 'y': (.5, .035, .5)}[eje]; mp.inputs['Scale'].default_value = tuple(v * veta for v in e)
    a.inputs['Scale'].default_value = 1; a.inputs['Detail'].default_value = 5; a.inputs['Distortion'].default_value = 1.1; f.inputs['Scale'].default_value = 7; f.inputs['Detail'].default_value = 8; f.inputs['Roughness'].default_value = .7
    l.new(t.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], a.inputs['Vector']); l.new(mp.outputs[0], f.inputs['Vector']); mx.operation = 'MULTIPLY_ADD'; l.new(f.outputs[0], mx.inputs[0]); mx.inputs[1].default_value = .55
    l.new(a.outputs[0], mx.inputs[2]); q = r.color_ramp; q.elements[0].position = .52; q.elements[0].color = color(oscuro); q.elements[1].position = 1; q.elements[1].color = color(claro); e2 = q.elements.new(.74); e2.color = color(medio)
    l.new(mx.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); bu.inputs['Strength'].default_value = relieve; bu.inputs['Distance'].default_value = .1; l.new(mx.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    M[k] = m; return m

def pinta(o, m): o.data.materials.clear(); o.data.materials.append(m); return o
def suave(o):
    for p in o.data.polygons: p.use_smooth = True
    return o
def bisel(o, r, n=3): b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = n; b.limit_method = 'ANGLE'; return o

def caja(x0, x1, y0, y1, z0, z1, m, r=.12):
    me = bpy.data.meshes.new('c'); me.from_pydata([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    me.update(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); pinta(o, m)
    return bisel(o, r) if r else o

def torno(perfil, m, x=0, y=0, z=0, n=64, ondas=0, amp=0):
    """Gira un perfil [(radio, z)…]. Con ondas, hace gajos."""
    v, c = [], []
    for r, h in perfil:
        for i in range(n): a = 2 * math.pi * i / n; k = r * (1 + amp * math.cos(a * ondas)) if ondas else r; v.append((x + k * math.cos(a), y + k * math.sin(a), z + h))
    for j in range(len(perfil) - 1):
        for i in range(n): c.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], c); me.update(); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; return suave(pinta(o, m))

def bola(x, y, z, r, m, e=(1, 1, 1)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = e; return suave(pinta(o, m))
def suelo(z=0):
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, z)); o = bpy.context.object; o.is_shadow_catcher = True; return o

def foto(nombre, x0, x1, z0, z1, ojo, pp=16, muestras=None):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -D, ojo); o.rotation_euler = (math.pi / 2, 0, 0)
    if BORRADOR: pp /= 2; s.cycles.samples = 20
    w, h = x1 - x0, z1 - z0; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * D / w; c.shift_x = (x0 + x1) / 2 / w; c.shift_y = ((z0 + z1) / 2 - ojo) / w; c.clip_end = 5000; s.camera = o
    s.render.resolution_x = round(w * pp); s.render.resolution_y = round(h * pp); s.render.resolution_percentage = 100
    if muestras and not BORRADOR: s.cycles.samples = muestras
    s.render.filepath = str((SALIDA / nombre).resolve()); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
