import { faltan, tengo } from './faltan'
import type { Datos, Obra } from './tipos'

export type Compra = { obra: Obra; numeros: number[]; precio: number; cierra: boolean; motivo: string }
export type Pedido = { compras: Compra[]; total: number; sinPrecio: Obra[] }

const TOPE = 12

/** Orden en que conviene comprar: primero los huecos del medio y luego hacia delante. */
function orden(obra: Obra, d: Datos) {
  const mios = tengo(obra, d.tomos), max = mios.at(-1) ?? 0, f = faltan(obra, d.tomos)
  return { huecos: f.filter(n => n < max), siguientes: f.filter(n => n > max), mios }
}

const precioDe = (obra: Obra, n: number, d: Datos) =>
  d.tomos.find(t => t.obraId === obra.id && t.numero === n)?.precio ?? obra.precio

/**
 * Elige qué comprar sin pasarse del presupuesto (en céntimos).
 * De cada serie se compra siempre en orden, así que solo hay que decidir cuántos de cada una.
 */
export function preparaPedido(d: Datos, presupuesto: number): Pedido {
  const sinPrecio: Obra[] = []
  type Opcion = { precio: number; valor: number; numeros: number[]; obra: Obra; cierra: boolean; motivo: string }
  const grupos: Opcion[][] = []

  for (const obra of d.obras) {
    const { huecos, siguientes, mios } = orden(obra, d)
    const cola = [...huecos, ...siguientes]
    if (!cola.length) continue
    const opciones: Opcion[] = []
    let precio = 0, valor = 0
    for (let k = 0; k < Math.min(cola.length, TOPE); k++) {
      const p = precioDe(obra, cola[k], d)
      if (p === undefined) break
      precio += p
      const hueco = k < huecos.length
      valor += 10 + 24 / cola.length + (hueco ? 7 : 0) + (mios.length ? 4 : 0) - k * 0.5
      const cierra = k === cola.length - 1
      opciones.push({
        obra, precio, numeros: cola.slice(0, k + 1).sort((a, b) => a - b), cierra,
        valor: valor + (cierra && obra.tipo === 'serie' ? 18 : 0),
        motivo: obra.tipo === 'unico' ? 'Lo tenías apuntado' : cierra ? 'Cierras la colección' : hueco ? 'Tapa un hueco' : mios.length ? 'Para seguir la serie' : 'Para empezarla',
      })
    }
    if (opciones.length) grupos.push(opciones)
    else sinPrecio.push(obra)
  }

  // Mochila por grupos: mejor[c] = lo mejor que se puede comprar gastando c como mucho
  const C = Math.max(0, Math.min(Math.floor(presupuesto), 50000))
  let mejor = new Float64Array(C + 1)
  const elegido: Int16Array[] = []
  for (const g of grupos) {
    const nuevo = mejor.slice(), cual = new Int16Array(C + 1).fill(-1)
    g.forEach((o, i) => {
      for (let c = o.precio; c <= C; c++) {
        const v = mejor[c - o.precio] + o.valor
        if (v > nuevo[c] + 1e-9) { nuevo[c] = v; cual[c] = i }
      }
    })
    mejor = nuevo
    elegido.push(cual)
  }
  const compras: Compra[] = []
  let c = C
  for (let g = grupos.length - 1; g >= 0; g--) {
    const i = elegido[g][c]
    if (i < 0) continue
    const { obra, numeros, precio, cierra, motivo } = grupos[g][i]
    compras.push({ obra, numeros, precio, cierra, motivo })
    c -= precio
  }
  compras.sort((a, b) => +b.cierra - +a.cierra || a.precio - b.precio)
  return { compras, total: compras.reduce((s, x) => s + x.precio, 0), sinPrecio }
}
