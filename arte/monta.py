"""Pasa los renders a WebP en src/arte, hace la pared y le da perspectiva al suelo. Uso: monta.py renders ../src/arte"""
import sys; from pathlib import Path; from PIL import Image, ImageFilter
import numpy as np
de, a = Path(sys.argv[1]), Path(sys.argv[2]); a.mkdir(exist_ok=True)
DESUELO = ('butaca', 'pie', 'ficus', 'recreativa', 'puf', 'gato', 'mesa', 'gigante')
for f in sorted(de.glob('*.png')):
    if f.stem == 'tarima' or f.stem[0] == '_': continue
    m = Image.open(f).convert('RGBA'); q = np.array(m)
    if f.stem.startswith('a-') or f.stem[2:] in DESUELO or f.stem.endswith('-detras'):
        # La sombra se funde con el borde de la imagen; si no, se vería cortada
        A, L = q.shape[:2]; x = np.minimum(np.arange(L), np.arange(L)[::-1]) / (L * .13); y = np.minimum(np.arange(A)[::-1] / (A * .05), np.arange(A) / (A * .3)); k = np.clip(x, 0, 1)[None] * np.clip(y, 0, 1)[:, None]
        sombra = q[..., :3].max(-1) < 12; sombra &= q[..., 3] < 235; q[..., 3] = np.where(sombra, q[..., 3] * k * k * .85, q[..., 3]); m = Image.fromarray(q)
    if f.stem[:2] == 's-' and f.stem[2:] not in DESUELO and 'alfombra' not in f.stem:
        # Lo de la pared proyecta la sombra a los cuatro lados
        A, L = q.shape[:2]; k = np.clip(np.minimum(np.arange(L), np.arange(L)[::-1]) / (L * .09), 0, 1)[None] * np.clip(np.minimum(np.arange(A), np.arange(A)[::-1]) / (A * .09), 0, 1)[:, None]; sombra = (q[..., :3].max(-1) < 12) & (q[..., 3] < 235); q[..., 3] = np.where(sombra, q[..., 3] * k * .85, q[..., 3]); m = Image.fromarray(q)
    if f.stem.endswith('-delante'): q[:round(q.shape[0] * (50 - 22.6) / 53), :, 3] = 0; b = round(q.shape[1] * (19 - 10.7) / 38); q[:, :b, 3] = q[:, -b:, 3] = 0; q[round(q.shape[0] * 50.2 / 53):, :, 3] = 0; m = Image.fromarray(q)  # solo la pared de delante
    m.convert('RGB' if q[..., 3].min() > 250 else 'RGBA').save(a / f'{f.stem}.webp', quality=82, alpha_quality=85, method=6)
# Suelo: las filas del fondo se aprietan. A lo ancho no cambia, para poder repetirlo
def piso(t, nombre, n=260, q=80):
    H = t.shape[0]; y = (1 - np.linspace(0, 1, n + 1) ** .62) * (H * .98); filas = np.stack([t[int(max(0, H - y[i])):max(int(H - y[i + 1]), int(max(0, H - y[i])) + 1)].mean(0) for i in range(n)])
    filas *= np.linspace(.5, 1, n)[:, None, None] ** .8; Image.fromarray(filas.clip(0, 255).astype('uint8')).save(a / f'{nombre}.webp', quality=q, method=6)
if (de / 'tarima.png').exists():
    t = np.asarray(Image.open(de / 'tarima.png').convert('RGB')).astype(float); g = t.mean(-1, keepdims=True); g = (g - g.mean()) / g.std()
    piso(t, 'suelo'); piso(np.array([205, 178, 142.]) * (1 + g * .1), 'suelo-claro'); piso(np.array([74, 44, 30.]) * (1 + g * .26), 'suelo-nogal')
# Pared de yeso pintada: ruido que se repite sin costura
r = np.random.default_rng(7); N = 512; f = np.fft.fftfreq(N); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
def ruido(e): z = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) / k ** e).real; return (z - z.mean()) / z.std()
h = ruido(1.1); luz = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 3.2 + ruido(1.7) * 1.6; c = np.array([246, 246, 246.])  # casi blanca: la app la tiñe del color elegido
Image.fromarray((c * (1 + luz[..., None] * .0055)).clip(0, 255).astype('uint8')).save(a / 'pared.webp', quality=70, method=6)
# Papeles de pared: también casi blancos. Se repiten sin costura
Z = 768; f = np.fft.fftfreq(Z); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
def nube(e): z = np.fft.ifft2(np.fft.fft2(r.normal(size=(Z, Z))) / k ** e).real; return (z - z.mean()) / z.std()
def papel(v, nombre): Image.fromarray((v.clip(0, 1) * 250)[..., None].repeat(3, -1).astype('uint8')).save(a / f'papel-{nombre}.webp', quality=72, method=6)
def relieve(h, fuerza): return (np.roll(h, 1, 0) - np.roll(h, -1, 0) + .6 * (np.roll(h, 1, 1) - np.roll(h, -1, 1))) * -fuerza
def funde(m, n=3): return np.asarray(Image.fromarray((np.pad(m, 24, 'wrap') * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(n))).astype(float)[24:-24, 24:-24] / 255
yy, xx = np.mgrid[0:Z, 0:Z]; grano = nube(.6) * .008 + nube(1.3) * .012
# Ladrillo pintado: 8 hiladas de 4
fila = yy // 96; px = (xx + (fila % 2) * 96) % Z; col = px // 192; d = np.minimum(np.minimum(yy % 96, 95 - yy % 96), np.minimum(px % 192, 191 - px % 192)) + nube(1) * 1.3; l = funde(np.clip((d - 3) / 5, 0, 1), 1.5)
papel(.9 + (r.random((8, 4)) * .09 - .045)[fila, col] * l - (1 - l) * .13 + relieve(l + nube(1.1) * .03, .55) + grano * 1.6, 'ladrillo')
# Listones de madera pintada
d = np.minimum(xx % 64, 63 - xx % 64); l = funde(np.clip((d - 3) / 4, 0, 1), 1.2); veta = np.asarray(Image.fromarray(nube(.5)).resize((Z, 12)).resize((Z, Z))); papel(.94 - (1 - l) * .34 + relieve(l, .25) + veta * .012 + grano, 'listones')
papel(.965 - .075 * ((xx // 96) % 2) + grano, 'rayas')
# Trama de puntos, como la tinta de un tebeo
d = np.minimum(np.hypot((xx % 64) - 32, (yy % 64) - 32), np.hypot(((xx + 32) % 64) - 32, ((yy + 32) % 64) - 32)); papel(.965 - .105 * np.clip(11 - d, 0, 1) + grano, 'puntos')
# Rayos que salen de abajo, en zigzag: vale para repetir
t = np.abs((xx % 128) - 64); papel(.965 - .085 * (((yy + t) // 48) % 2) + grano, 'zigzag')
# Suelos sin veta
H = 720; yy, xx = np.mgrid[0:H, 0:1680]; q = np.random.default_rng(3); c = (((xx // 210) + (yy // 180)) % 2)[..., None]; junta = (np.minimum(np.minimum(xx % 210, 209 - xx % 210), np.minimum(yy % 180, 179 - yy % 180)) < 2)[..., None]
n2 = np.asarray(Image.fromarray(nube(1.5)).resize((1680, H)))[..., None]; piso(np.where(junta, 120, np.where(c, np.array([232, 226, 216.]), np.array([44, 38, 42.]))) * (1 + n2 * .02), 'suelo-ajedrez')
t = np.full((H, 1680, 3), [214, 207, 198.]); im = Image.fromarray(t.astype('uint8')); from PIL import ImageDraw; dr = ImageDraw.Draw(im)
for _ in range(2600): x, y, s, g = q.uniform(0, 1680), q.uniform(0, H), q.uniform(2, 8), q.uniform(0, 6.3); p = [(x + s * q.uniform(.6, 1) * np.cos(g + i * 1.257), y + 1.5 * s * q.uniform(.6, 1) * np.sin(g + i * 1.257)) for i in range(5)]; cc = ['#8f8278', '#b25a45', '#5f7a78', '#efe9df', '#3f3a3c', '#d3a55d'][q.integers(6)]; [dr.polygon([(u + o, v) for u, v in p], fill=cc) for o in (0, -1680, 1680)]
piso(np.asarray(im).astype(float), 'suelo-terrazo', q=62)
piso(np.array([126, 128, 142.]) * (1 + q.normal(size=(H, 1680, 1)) * .07 + n2 * .03), 'suelo-moqueta', q=55)
print(sum(x.stat().st_size for x in a.glob('*.webp')) // 1024, 'KB')
