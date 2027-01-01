/** Qué hace la app al cambiar de pantalla. Sin navegador, para poder probarlo. */
export type Ruta = string[]
export const partes = (hash: string): Ruta => hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)

/** Lo que tienen en común la pantalla de antes y la de ahora: se ve crecer de una a otra. */
export function enComun(de: Ruta, a: Ruta): string | undefined {
  const o = [a, de].find(r => r[0] === 'obra' && r[1]), s = [a, de].find(r => r[0] === 'sitio' && r[1]), h = [a, de].find(r => r[0] === 'sala')
  if (de[0] === a[0] && de[1] === a[1]) return undefined
  return o ? `obra:${o[1]}` : s ? `sitio:${s[1]}` : h ? `sala:${h[1] ?? ''}` : undefined
}

/** Recuerda por dónde se ha pasado, para saber si se vuelve y a qué altura estaba cada pantalla. */
export function camino(inicio: string) {
  const pila = [inicio], altura = new Map<string, number>()
  return {
    va(a: string, y: number) {
      altura.set(pila.at(-1)!, y)
      const vuelve = pila.length > 1 && pila.at(-2) === a
      if (vuelve) pila.pop(); else pila.push(a)
      return { vuelve, y: vuelve ? altura.get(a) ?? 0 : 0 }
    },
  }
}
