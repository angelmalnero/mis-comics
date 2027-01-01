"""Librerías, vitrina y expositor. Cada una en tres trozos que encajan: remate, balda (se repite) y zócalo."""
from comun import *
ANCHO, LADO, LIBRE, TABLA, FONDO, ZOCALO = 60, 2, 30, 2, 24, 7
PASO = LIBRE + TABLA

def roble(e): return madera('roble', '#8a5f38', '#b98a58', '#d6ad7c', eje=e)
def nogal(e): return madera('nogal', '#2a150c', '#4b2918', '#6d4026', rug=.38, eje=e)
def abedul(e): return madera('abedul', '#c9a877', '#e0c69b', '#eedbb8', rug=.55, eje=e, veta=.7)
def blanco(e): return liso('blanco', '#eceae4', .42)
def negro(e): return madera('negro', '#0d0c0c', '#1b1919', '#2c2927', rug=.4, eje=e, relieve=.2)
def acero(e): return liso('acero', '#8d979d', .36, metal=.85)

def cuerpo(mat, fondo=None, niveles=3, div=0, inclina=False, cristal=False):
    X = ANCHO / 2; alto = niveles * PASO + TABLA
    for s in (-1, 1): caja(*sorted((s * X, s * (X - LADO))), 0, FONDO, -ZOCALO, alto, mat('z'))
    caja(-X + LADO, X - LADO, FONDO - 1, FONDO, -ZOCALO, alto, fondo or mat('z'), 0)
    for i in range(niveles + 1):
        vid = cristal and 0 < i < niveles
        caja(-X + LADO, X - LADO, .15, FONDO - 1, i * PASO + (.9 if vid else 0), i * PASO + TABLA, M['vidrio'] if vid else mat('x'))
        if div and i < niveles: caja(-1, 1, .3, FONDO - 1, i * PASO + TABLA, (i + 1) * PASO, mat('z'))
        if inclina and i < niveles:
            # Tablero inclinado para enseñar portadas, con un tope delante
            o = caja(-X + LADO, X - LADO, 0, 1, 0, 31, mat('x')); o.location = (0, 6, i * PASO + TABLA); o.rotation_euler = (math.radians(-22), 0, 0); caja(-X + LADO, X - LADO, .2, 1.4, i * PASO + TABLA, i * PASO + TABLA + 2.2, mat('x'))
        if cristal and i < niveles:
            # Tira de luz escondida arriba, delante
            l = luz(0, 2.5, (i + 1) * PASO - .8, (0, 14, i * PASO), 52, 34000, (1, .8, .55)); l.data.shape = 'RECTANGLE'; l.data.size_y = 1.5; l.visible_camera = False; l.visible_glossy = False; l.visible_transmission = False
    caja(-X + LADO, X - LADO, 1.2, 3, -ZOCALO, 0, mat('x'))

ESTILOS = {'madera': (roble, {}), 'blanca': (blanco, {}), 'negra': (negro, {}), 'metal': (acero, {}), 'cubos': (abedul, {'div': 1}), 'expositor': (nogal, {'inclina': True}), 'vitrina': (negro, {'cristal': True})}
solo = sys.argv[2:] or ESTILOS
for n in solo:
    mat, op = ESTILOS[n]; limpia(); luces(PASO * 1.5)
    if op.get('cristal'):
        v = liso('vidrio', '#dff2ec', .03); v.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .95
        op = {**op, 'fondo': liso('forro', '#7a6656', .8)}
    cuerpo(mat, **op); X = ANCHO / 2
    foto(f'{n}-balda.png', -X, X, PASO + TABLA - TABLA, 2 * PASO, PASO + TABLA + LIBRE / 2)
    foto(f'{n}-remate.png', -X, X, 3 * PASO, 3 * PASO + TABLA, 2.5 * PASO)
    foto(f'{n}-zocalo.png', -X, X, -ZOCALO, 0, PASO / 2)
