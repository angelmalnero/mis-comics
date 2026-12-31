# Mis cómics

App personal y en español para llevar una colección de cómics. React + Vite + TypeScript, empaquetada con Capacitor para Android.

## Reglas
- **Gratis.** Nada que pida tarjeta. No usar Supabase.
- **Repositorio público:** nunca subir copias de la colección, claves ni datos personales.
- Los tomos que faltan se calculan (`src/lib/faltan.ts`), nunca se guardan.
- El id de un tomo es `obraId:numero`; así no hay repetidos.
- Las reglas viven en `src/lib` y llevan pruebas. Las pantallas no deciden nada.
- Los datos guardados mandan: un cambio de esquema en `src/lib/db.ts` lleva una versión nueva de Dexie que conserve lo que haya.
- Funciona sin conexión. Internet solo para buscar un ISBN.
- La tienda de Panini bloquea las consultas automáticas. No saltárselo: los precios los pone el usuario y se enlaza a su buscador.

## Diseño
- Estantería rojo cereza, plana. El volumen es solo para los libros y el color lo ponen las portadas.
- Sin desenfoques, cristal, brillos, degradados decorativos, emojis ni letra manuscrita.
- Shrikhand para títulos y números grandes; Albert Sans para lo demás.
- Tomo es una caja de cartón. Habla corto y claro, y si no sabe algo lo dice.

## Comandos
`npm run dev`, `npm test`, `npm run build`, `npm run android`. Recorrido completo: `npm run build && npx vite preview` y `python3 pruebas.py` (necesita Playwright).

## Hecho
Colección, carrusel, lomos, almacén, Tomo, me faltan, pedido, alta con ISBN o escáner, copias y APK por GitHub Actions.

## Por hacer
1. Sincronizar móvil y ordenador con un Worker de Cloudflare y D1 (gratis): token en `wrangler secret`, cambios por `rev`, gana el más reciente, portadas de menos de 300 KB. Preguntar antes de desplegar.
2. Firma definitiva fuera del repositorio. Avisar antes: cambiar de firma obliga a desinstalar, así que primero hay que guardar una copia.
3. Varias portadas a la vez y elegir el encuadre del dibujo de los lomos.
