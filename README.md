# Mis cómics

Mi colección de cómics: qué tengo, qué me falta y en qué caja está.

<p><img src="docs/coleccion.png" width="230" alt="La estantería con los cómics"> <img src="docs/carrusel.png" width="230" alt="Carrusel de tomos de una serie"> <img src="docs/almacen.png" width="230" alt="Cajas y estanterías"> <img src="docs/tomo.png" width="230" alt="Tomo dice dónde está un cómic"></p>

- **Colección:** series y tomos únicos, con carrusel 3D y un dibujo en los lomos que se completa con la serie.
- **Almacén:** estanterías, vitrinas y cajas de cartón. Cada tomo sabe dónde está.
- **Tomo:** una caja de cartón a la que preguntar «¿dónde está…?», «¿qué me falta?» o «¿qué pido con 30 euros?». Funciona sin conexión y no usa ningún servicio de IA.
- **Me faltan y pedido del mes:** elige lo mejor que se puede comprar con un presupuesto.

Los cómics de las capturas son inventados.

## Instalarla en Android

Abre [la última versión](../../releases/latest) desde el móvil, descarga el `.apk` y ábrelo. Android pedirá permiso para instalar apps desde el navegador.

Es una APK de pruebas: está firmada con una clave pública que va en este repositorio. Instala solo las que descargues de aquí.

## Base de datos

El móvil y el ordenador usan la misma API y la misma base de datos SQL, en Cloudflare (Workers y D1), dentro del plan gratis y sin tarjeta. Cada aparato guarda además una copia para funcionar sin conexión.

Se prepara una vez:

1. Crea una cuenta en [Cloudflare](https://dash.cloudflare.com/sign-up).
2. En **Workers & Pages**, crea una aplicación importando este repositorio de GitHub. Nombre: `mis-comics`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. La base de datos se crea sola.
3. En el proyecto, **Settings → Variables and Secrets**, añade un secreto (tipo *Secret*) llamado `CLAVE` con tu contraseña, de 12 letras o más. Hasta entonces la API no se abre a nadie.
4. Abre la dirección `mis-comics.….workers.dev` en el ordenador, entra en Ajustes y pon la contraseña. Ahí mismo aparece la dirección para el móvil.

Después, cada cambio en `main` se publica solo. Ninguna copia ni contraseña debe subirse a este repositorio.

## Desarrollo

```bash
npm install
npm run dev        # en el navegador
npm test           # reglas: qué falta, preguntas, pedidos, copias
npm run android    # compila y pasa la app al proyecto de Android
```

Cada cambio en `main` fabrica una APK nueva con GitHub Actions y Cloudflare publica la web y la API. Hace falta Node 24 para la parte de Android.
