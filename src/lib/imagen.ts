const PAPEL = [255, 246, 228]
const luz = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contraste = (a: number[], b: number[]) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const hex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

export const COLORES = ['#0b5f6c', '#a83440', '#1737a8', '#4b2f86', '#a52f61', '#2a6b37', '#8a4a12', '#354050']

function carga(src: string) {
  return new Promise<HTMLImageElement>((ok, mal) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => mal(new Error('No se puede leer esa imagen.'))
    i.src = src
  })
}

/** Encoge la foto antes de guardarla para que la colección no engorde. */
export async function encoge(archivo: Blob, ancho = 600): Promise<string> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = await carga(url), k = Math.min(1, ancho / img.naturalWidth)
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const w = c.toDataURL('image/webp', 0.82)
    return w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', 0.82)
  } finally { URL.revokeObjectURL(url) }
}

/** Color plano sacado de la portada, oscurecido hasta que el texto claro se lea bien. */
export async function colorDe(src: string): Promise<string> {
  try {
    const img = await carga(src), c = document.createElement('canvas'); c.width = 24; c.height = 36
    const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, 24, 36)
    const px = x.getImageData(0, 0, 24, 36).data, cubos = new Map<number, number[]>()
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]], max = Math.max(r, g, b), sat = max ? (max - Math.min(r, g, b)) / max : 0
      const peso = 0.05 + sat * (max / 255), k = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5), q = cubos.get(k) ?? [0, 0, 0, 0]
      cubos.set(k, [q[0] + r * peso, q[1] + g * peso, q[2] + b * peso, q[3] + peso])
    }
    const q = [...cubos.values()].sort((a, b) => b[3] - a[3])[0]
    let col = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]
    while (contraste(col, PAPEL) < 6) col = col.map(v => v * 0.92)
    return hex(col)
  } catch { return COLORES[0] }
}
