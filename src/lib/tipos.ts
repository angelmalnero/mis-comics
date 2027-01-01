/** Versión para enseñar: sin cámara, sin internet y sin archivos */
export const DEMO = !!import.meta.env.VITE_DEMO

/** Qué parte de la imagen se ve en los lomos. Lo explica `encuadre.ts`. */
export type Encuadre = { x: number; y: number; zoom: number; /** alto partido por ancho de la imagen */ forma: number }

export type Formato = 'grapa' | 'fina' | 'blanda' | 'dura' | 'omnibus'

export type Obra = {
  id: string
  titulo: string
  tipo: 'serie' | 'unico'
  estado: 'abierta' | 'cerrada'
  /** null si no se sabe cuántos tomos tiene */
  total: number | null
  autores: string
  editorial: string
  /** Sin él, no se sabe */
  formato?: Formato
  /** Marvel Deluxe, Must-Have… Las conocidas están en `formatos.ts`, pero vale cualquiera */
  edicion?: string
  color: string
  portada?: string
  /** Imagen apaisada para el dibujo de los lomos. Sin ella se usa la portada. */
  panorama?: string
  /** Sin él, los lomos se pintan como siempre */
  encuadre?: Encuadre
  /** Cómo se ven los tomos en la estantería. Sin elegir, lo decide `vistaLomos`. */
  lomos?: 'portadas' | 'dibujo'
  /** Lo que suele costar un tomo, en céntimos */
  precio?: number
  creado: number
  tocado: number
  ejemplo?: boolean
  /** Cuándo se cambió por última vez. Lo pone la base de datos sola. */
  mod?: number
}

export type Tomo = {
  /** obraId:numero, para que no pueda haber dos iguales */
  id: string
  obraId: string
  numero: number
  loTengo: boolean
  sitioId?: string
  isbn?: string
  portada?: string
  precio?: number
  comprado?: string
  leido?: boolean
  nota?: number
  comentario?: string
  mod?: number
}

/** Cómo se llaman y qué miden está en `muebles.ts`. Los nombres de aquí se guardan: no cambiarlos. */
export type TipoSitio = 'madera' | 'blanca' | 'negra' | 'metal' | 'cubos' | 'expositor' | 'vitrina' | 'carton' | 'larga' | 'plastico'
/** Balda 0 es encima del mueble; la 1, la de arriba */
export type Adorno = { que: string; balda: number; lado: 'izquierda' | 'centro' | 'derecha' }

export type Sitio = {
  id: string; nombre: string; tipo: TipoSitio; donde: string; creado: number
  adornos?: Adorno[]
  /** Tiras de luz en las baldas */
  luz?: boolean
  /** Obra cuya portada va pegada en el frente de la caja. Se guarda cuál es, no la imagen */
  frontal?: string
  ejemplo?: boolean; mod?: number
}

/** Lo que hay entre dos muebles: una cosa en la pared y otra en el suelo. Qué es cada una está en `salas.ts` */
export type Rincon = { /** id del mueble que tiene a su izquierda; vacío, al principio */ tras: string; pared?: string; suelo?: string; /** obra que enseña el cuadro. Se guarda cuál es, no la imagen */ obra?: string }

/** Cómo está decorada una parte de la casa. Sin ficha, se pinta como siempre. */
export type Sala = {
  /** `sala:` y el nombre en minúsculas; las del ejemplo, `ej:` */
  id: string
  pared?: string; papel?: string; suelo?: string; alfombra?: string; techo?: string
  rincones?: Rincon[]
  /** En qué orden van los muebles. Los que no salen, al final */
  orden?: string[]
  ejemplo?: boolean; mod?: number
}

export type Datos = { obras: Obra[]; tomos: Tomo[]; sitios: Sitio[]; salas?: Sala[] }

export const idTomo = (obraId: string, numero: number) => `${obraId}:${numero}`
