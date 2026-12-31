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

## Datos

Todo se guarda en el propio aparato y funciona sin conexión. Desde Ajustes se pueden conectar el móvil y el ordenador: los datos pasan por un repositorio **privado** de quien la usa, con una llave que solo abre ese repositorio. La app se niega a usar uno público.

Ninguna copia debe subirse a este repositorio.

## Desarrollo

```bash
npm install
npm run dev        # en el navegador
npm test           # reglas: qué falta, preguntas, pedidos, copias
npm run android    # compila y pasa la app al proyecto de Android
```

Cada cambio en `main` fabrica una APK nueva con GitHub Actions y, si Pages está encendido, publica la versión de ordenador. Hace falta Node 24 para la parte de Android.
