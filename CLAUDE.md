# Mis cómics

App personal y en español para llevar una colección de cómics. React + Vite + TypeScript, empaquetada con Capacitor para Android.

## Reglas
- **Gratis.** Nada que pida tarjeta. No usar Supabase.
- **Repositorio público:** nunca subir copias de la colección, claves ni datos personales.
- Los tomos que faltan se calculan (`src/lib/faltan.ts`), nunca se guardan.
- El id de un tomo es `obraId:numero`; así no hay repetidos.
- Las reglas viven en `src/lib` y llevan pruebas. Las pantallas no deciden nada.
- Los datos guardados mandan: un cambio de esquema en `src/lib/db.ts` lleva una versión nueva de Dexie que conserve lo que haya.
- Funciona sin conexión. Internet solo para buscar un ISBN y sincronizar.
- Las portadas por ISBN salen solo de Open Library, directas desde la app: deja descargarlas y manda CORS en toda la cadena. Google Books no: sin CORS y sus condiciones no dejan guardar copias. No sacarlas de tiendas, Whakoom, Tebeosfera ni GCD.
- La tienda de Panini bloquea las consultas automáticas. No saltárselo: los precios los pone el usuario y se enlaza a su buscador.

## Diseño
- La pantalla principal es una habitación realista con muebles hechos en 3D. El usuario pidió después una app más bonita, limpia y animada: fondo claro, tarjetas blancas y un solo color fuerte (cereza) para el botón principal de cada pantalla. Amarillo solo para avisos y celebraciones.
- **Claro y oscuro** (`src/lib/aspecto.ts`): automático, claro u oscuro, en `localStorage` de cada aparato. Pinta `data-oscuro` en `<html>`; `index.html` hace la misma cuenta antes de pintar nada. Colores siempre con las variables de `:root` en `src/estilo.css`: `--cereza` es fondo de botón y `--guinda` letra de acento; `--sobre` va encima de `--tinta`, y `--negra` encima de blanco o amarillo fijos. De noche `src/piezas/Noche.tsx` pone encima de cada pared (`.cuarto`, `.vista`) un mapa de luz que multiplica, con un claro (`.haz.de-…`) por cada lámpara: nada de filtros ni velos. Lo que se lee o se toca va por encima (`z-index: 3`), así que ningún padre suyo puede llevar `transform`, `filter` u `opacity`. El interruptor (`.llave`) marca `data-va` en `<html>` mientras dura el cambio.
- Luz, sombra y brillo en muebles, cómics y adornos. En el resto, sombra solo para lo que flota (menú del cómic sacado y avisos). Sin emojis ni letra manuscrita.
- Shrikhand para títulos y números grandes; Albert Sans para lo demás.
- Tomo es una caja de cartón. Habla corto y claro, y si no sabe algo lo dice.
- Lo que se usa a diario va a la vista; lo demás, en «Más datos» o en una hoja.

## Animaciones
- CSS y el navegador; `motion` solo en el carrusel. Solo `transform` y `opacity`, con las curvas `--muelle` y `--suelta`.
- Al cambiar de pantalla manda `useRuta` (`src/piezas/base.tsx`) con View Transitions. Lo que tienen en común dos pantallas crece de una a otra: `useViva('sitio:id')` u `useViva('obra:id')`, y solo un elemento puede llevarlo a la vez. Qué crece y a qué altura se vuelve está en `src/lib/ruta.ts`. Si el navegador no puede, cambia sin más.
- La casa se monta una sola vez, al abrir la app (`.entra`).
- `avisa()` dice lo que acaba de pasar y, si se le da, ofrece deshacerlo; `celebra()` solo al completar una serie.
- Con `prefers-reduced-motion` no se mueve nada y todo sigue a la vista. En código, `calma()`.
- `Hoja` tarda 200 ms en cerrarse: en las pruebas, esperar a que no haya `dialog`. Mientras dura un cambio de pantalla los toques no llegan: esperar a `!document.activeViewTransition`.

## Comandos
Node 24 (lo pide Capacitor 9). `npm run dev`, `npm test`, `npm run build`, `npm run android`, `npm run api` (web y API en local, con `CLAVE` en `.dev.vars`). Recorrido completo: `npm run build && npx vite preview` y `python3 pruebas.py`; sincronización con dos navegadores, `python3 pruebas_sinc.py` (necesitan Playwright).

## Sincronización
- Base de datos común en Cloudflare D1 y API en `api/worker.ts`, que sirve también la web. `wrangler.jsonc` no lleva `database_id`: se crea al desplegar. El usuario eligió esto en vez de GitHub.
- Tablas `obras`, `tomos`, `sitios`, `salas` (JSON en `datos` más columnas calculadas) y `portadas` por huella. Las crea la propia API la primera vez.
- `estado.rev` sube con cada escritura. `POST /api/cambios` entra entero o nada, y da 409 si la revisión no es la última.
- `src/lib/sinc.ts` habla con la API y mantiene la copia de cada aparato. Si `estado.base` cambia, es otra base de datos: juntar, no borrar.
- La contraseña es el secreto `CLAVE` de Cloudflare.
- `salas` llegó en la versión 3 de Dexie. Una base, una API o una app de antes pueden no mandarla: no es lo mismo que mandarla vacía, y no se borra nada por eso.
- `src/lib/mezcla.ts` junta a tres bandas (aquí, fuera y la última vez que coincidieron). Gana lo más reciente; entre borrar y cambiar, gana cambiar.
- `mod` lo ponen los ganchos de `db.ts`. No escribirlo a mano.
- `src/lib/enchufe.ts` decide cuándo: al abrir, al volver, 3 s después de un cambio y cada minuto.
- La contraseña de cada aparato vive en la tabla `aparato`, que no se copia ni se sincroniza. No imprimirla nunca.
- La colección de ejemplo no se sube.

## Firma
- El keystore y su contraseña son los secretos `FIRMA_KEYSTORE` (en base64) y `FIRMA_CLAVE` de GitHub; el alias es `mis-comics`. Sin ellos se usa `pruebas.keystore`, que es pública. Nunca subir otro keystore.
- Cambiar de firma obliga a desinstalar. Avisar antes: primero hay que guardar una copia.
- La release va sin `minifyEnabled`: ahorra poco y puede romper los plugins de Capacitor.
- Los secretos solo se leen en `main`. En un pull request se firma con una clave de usar y tirar y no se publica nada.

## Web sin conexión
- `src/sw.ts` (reglas en `src/lib/sinred.ts`) solo guarda la lista de archivos que `vite.config.ts` le escribe al compilar. Nunca añadirle un `cache.put`: así no puede guardar nada de `/api`.
- La página va primero a internet, así que una versión nueva sale a la primera. La versión es una huella de los archivos; no se cambia a mano.
- En la APK no se registra (`src/lib/instala.ts`).

## Hecho
Colección, carrusel, lomos, almacén, Tomo, me faltan, pedido, alta con ISBN o escáner, copias, sincronización, APK por GitHub Actions, firma definitiva, varias portadas a la vez (`src/lib/portadas.ts` propone, la pantalla enseña y solo entonces se guarda), encuadre de los lomos, portadas por ISBN, web sin conexión, muebles realistas con adornos, habitaciones decoradas y modo oscuro.

## Estantería de una serie
- `vistaLomos` en `src/lib/faltan.ts`: cada tomo con su portada (`Frentes`), salvo que haya panorama, encuadre o `obra.lomos` diga otra cosa. `obra.lomos` es opcional y sin índice.
- El hueco del siguiente número (`siguiente`) se calcula, no se guarda, y no cuenta como que falta.

## Formato y edición
- `obra.formato` (lista cerrada) y `obra.edicion` (texto; las conocidas, en `src/lib/formatos.ts`) son opcionales y sin índice. Sin formato se pinta como siempre.
- Un título puede repetirse en ediciones distintas: para saber si es el mismo, `laMisma`, no comparar títulos a mano. `conNombres` añade la edición al título solo para enseñarlo; nunca se guarda ni se pasa a Editar.
- Las grapas no llevan ISBN: su ficha no ofrece buscar portadas.

## Muebles
- La pestaña principal (`Casa`, en `src/pantallas/Almacen.tsx`) enseña los sitios por parte de la casa. La lista de siempre, con filtros, está en `#/lista`.
- Cada habitación es una fila que se desliza y enseña tres baldas de cada mueble. Arriba se busca un cómic (`src/lib/busca.ts`); «Ver dónde» abre `#/sitio/id/obraId`, que lo ilumina. Dentro de un mueble, tocar un cómic lo saca (`Sacado`); el teclado y el lector de pantalla usan la lista de al lado.
- `src/lib/muebles.ts` lo mide todo en centímetros y reparte los cómics (`coloca`, `enCaja`); `src/piezas/Mueble.tsx` los pinta encima de las imágenes, a la escala que diga `--cm`. Las grapas van de frente y montadas, lo demás de canto; en vitrina y expositor, todo de frente.
- Las imágenes de `src/arte` salen de `arte/*.py` con Blender (`pip install bpy pillow numpy fonttools brotli`, Python 3.13): `cajas.py`, `muebles.py`, `adornos.py` y `sala.py` dibujan en una carpeta y `monta.py` las pasa a WebP. `BORRADOR=1` va mucho más rápido. Si cambia una medida, cambiarla en los dos lados.
- `sitio.adornos` (balda 0 es encima del mueble), `sitio.luz` y `sitio.frontal` son opcionales y sin índice: no cambian el esquema de Dexie ni el de D1. `frontal` guarda el id de la obra, nunca la imagen. Al editar un sitio, `update`, no `put`, para no perderlos.
- Las claves de `TipoSitio` y de `ADORNOS` se guardan: no cambiarlas. Una que no se conoce se pinta como librería o no se pinta.
- Los adornos son diseños propios. Nada de personajes de nadie: el repositorio es público.

## Habitaciones
- Cada parte de la casa puede tener su ficha en `salas`: pared, papel, suelo, alfombra, techo, `orden` de los muebles y `rincones` (lo que hay entre ellos). El id sale del nombre de la habitación (`claveSala`); la del ejemplo lleva `ej:` y no se sincroniza. Sin ficha se pinta como siempre, con el color que hubiera en `localStorage` (`paredDeAntes`).
- Se cambia con `decora` y, si una habitación se queda sin muebles porque se van a otra, `mudaSala` se lleva la decoración (`src/lib/db.ts`).
- `src/lib/salas.ts` tiene los catálogos y las reglas: `huecos` da uno a cada lado de cada mueble y no pierde lo de un mueble quitado; `reparte` cuelga lo de la pared encima de lo del suelo, o al lado si no cabe. Las claves se guardan: no cambiarlas; una que no se conoce no se pinta.
- La cabecera va en liso y la pared empieza debajo. La habitación cabe entera encima del menú: `altoDe` y `escala` (`src/lib/muebles.ts`) dan los centímetros y los píxeles, y `Suelo` los pone en `--cm`.
- `src/piezas/Cuarto.tsx` la pinta, igual en la portada que en `#/sala/nombre` (`src/pantallas/Habitacion.tsx`), donde se decora. `#/sitio/id/decorar` abre un mueble ya en decorar. El cuadro guarda el id de la obra, nunca la imagen.
- `arte/sala.py` dibuja las cosas de la habitación; `monta.py` hace además los papeles (casi blancos: el CSS los tiñe) y los suelos.

## Encuadre de los lomos
- `obra.encuadre` guarda el punto de la imagen que queda en el centro, el zoom y la forma de la imagen; nunca píxeles, para que valga en cualquier pantalla. Es opcional y no lleva índice, así que no cambia el esquema de Dexie ni el de D1.
- Sin encuadre se pinta como siempre. Cambiar la portada lo borra.
