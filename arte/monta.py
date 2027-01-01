"""Pasa los renders a WebP en src/arte, hace la pared y le da perspectiva al suelo. Uso: monta.py renders ../src/arte"""
import sys; from pathlib import Path; from PIL import Image, ImageFilter
import numpy as np
de, a = Path(sys.argv[1]), Path(sys.argv[2]); a.mkdir(exist_ok=True)
for f in sorted(de.glob('*.png')):
    if f.stem == 'tarima': continue
    m = Image.open(f).convert('RGBA'); q = np.array(m)
    if f.stem.startswith('a-') or f.stem.endswith('-detras'):
        # La sombra se funde con el borde de la imagen; si no, se vería cortada
        A, L = q.shape[:2]; x = np.minimum(np.arange(L), np.arange(L)[::-1]) / (L * .13); y = np.minimum(np.arange(A)[::-1] / (A * .05), np.arange(A) / (A * .3)); k = np.clip(x, 0, 1)[None] * np.clip(y, 0, 1)[:, None]
        sombra = q[..., :3].max(-1) < 12; sombra &= q[..., 3] < 235; q[..., 3] = np.where(sombra, q[..., 3] * k * k * .85, q[..., 3]); m = Image.fromarray(q)
    if f.stem.endswith('-delante'): q[:round(q.shape[0] * (50 - 22.6) / 53), :, 3] = 0; b = round(q.shape[1] * (19 - 10.7) / 38); q[:, :b, 3] = q[:, -b:, 3] = 0; q[round(q.shape[0] * 50.2 / 53):, :, 3] = 0; m = Image.fromarray(q)  # solo la pared de delante
    m.convert('RGB' if q[..., 3].min() > 250 else 'RGBA').save(a / f'{f.stem}.webp', quality=82, alpha_quality=85, method=6)
# Suelo: las filas del fondo se aprietan. A lo ancho no cambia, para poder repetirlo
t = np.asarray(Image.open(de / 'tarima.png').convert('RGB')).astype(float); n = 260; H = t.shape[0]
y = (np.linspace(0, 1, n + 1) ** .62)[::-1] * (H * .98); filas = np.stack([t[int(max(0, H - y[i])):max(int(H - y[i + 1]), int(max(0, H - y[i])) + 1)].mean(0) for i in range(n)])
filas *= np.linspace(.5, 1, n)[:, None, None] ** .8; Image.fromarray(filas.clip(0, 255).astype('uint8')).save(a / 'suelo.webp', quality=80, method=6)
# Pared de yeso pintada: ruido que se repite sin costura
r = np.random.default_rng(7); N = 512; f = np.fft.fftfreq(N); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
def ruido(e): z = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) / k ** e).real; return (z - z.mean()) / z.std()
h = ruido(1.1); luz = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * 3.2 + ruido(1.7) * 1.6; c = np.array([246, 246, 246.])  # casi blanca: la app la tiñe del color elegido
Image.fromarray((c * (1 + luz[..., None] * .0055)).clip(0, 255).astype('uint8')).save(a / 'pared.webp', quality=70, method=6)
print(sum(x.stat().st_size for x in a.glob('*.webp')) // 1024, 'KB')
