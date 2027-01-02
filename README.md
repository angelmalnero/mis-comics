# Mis cómics

Mi colección de cómics: qué tengo, qué me falta y en qué caja está.

<p><img src="docs/coleccion.png" width="230" alt="La estantería con los cómics"> <img src="docs/carrusel.png" width="230" alt="Carrusel de tomos de una serie"> <img src="docs/almacen.png" width="230" alt="Cajas y estanterías"> <img src="docs/habitacion.png" width="230" alt="Decorar una habitación en modo oscuro"> <img src="docs/tomo.png" width="230" alt="Tomo dice dónde está un cómic"></p>

- **Muebles:** la pantalla principal. Librerías, vitrinas, expositores y cajas realistas con tus cómics dentro, a su tamaño. Se decoran con adornos y luz, y en las cajas se pega una portada. Toca un cómic para sacarlo de la balda, busca uno y la app te enseña dónde está.
- **Habitaciones:** cada parte de la casa se decora entera: color, papel, suelo, alfombra, techo y cosas entre los muebles, como una lámpara, una máquina recreativa o un cuadro con la portada de uno de tus cómics. También cambias los muebles de orden.
- **Modo oscuro:** solo, cuando lo tenga puesto el aparato, o a mano con el interruptor de la pared. Al apagar, el cuarto se queda a oscuras y las lámparas se van encendiendo: cada una alumbra lo que tiene cerca.
- **Colección:** series y tomos únicos, con carrusel 3D y una estantería donde cada número enseña su portada.
- **Formato y edición:** grapa, tapa blanda fina, tapa blanda, tapa dura u omnibus, y la línea de Marvel (Must-Have, Deluxe, Gold…) u otra que escribas. El mismo título en dos ediciones son dos cómics. Se filtra por ellos en la colección.
- **Series que siguen saliendo:** siempre hay un hueco para el siguiente, y «Añadir números» apunta muchos de golpe. No hace falta saber cuántos serán.
- **Portadas:** en la ficha de una serie, «Poner varias portadas» reparte las fotos entre los tomos. Si el archivo se llama «Faro Norte 03.jpg», propone el 3; si no, va por orden. Antes de guardar se puede cambiar.
- **Portadas por ISBN:** «Buscar portadas por ISBN» mira en [Open Library](https://openlibrary.org) todos los tomos de la serie que no la tienen y enseña lo que encuentra antes de guardar. No las tiene todas, y las grapas no llevan ISBN.
- **Dibujo de los lomos:** «Ver los lomos» cambia las portadas por un solo dibujo que se completa con la serie. «Encuadrar el dibujo» deja moverlo y ampliarlo con el dedo, el ratón o el teclado (flechas, más y menos).
- **Tomo:** una caja de cartón a la que preguntar «¿dónde está…?», «¿qué me falta?» o «¿qué pido con 30 euros?». Funciona sin conexión y no usa ningún servicio de IA.
- **Me faltan y pedido del mes:** elige lo mejor que se puede comprar con un presupuesto.

Los cómics de las capturas son inventados.

## Instalarla en Android

Abre [la última versión](../../releases/latest) desde el móvil, descarga el `.apk` y ábrelo. Android pedirá permiso para instalar apps desde el navegador.

Instala solo las que descargues de aquí. Las notas de cada versión dicen si lleva la firma definitiva o la de pruebas, que es pública y va en este repositorio.

## Firma definitiva

GitHub Actions firma la APK con un keystore guardado en los secretos del repositorio. Si faltan, usa la firma de pruebas y lo avisa en el registro.

Se prepara una vez, en Windows con PowerShell:

1. Instala Java, que trae `keytool`, y abre una ventana nueva de PowerShell:

   ```powershell
   winget install EclipseAdoptium.Temurin.21.JDK
   ```

2. Crea el keystore. Te pedirá una contraseña dos veces; usa solo letras sin acentos y números, y apúntala:

   ```powershell
   keytool -genkeypair -storetype PKCS12 -keystore "$HOME\mis-comics.keystore" -alias mis-comics -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Mis comics"
   ```

3. Cópialo al portapapeles en forma de texto:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\mis-comics.keystore")) | Set-Clipboard
   ```

4. En GitHub, **Settings → Secrets and variables → Actions → New repository secret**, crea dos:
   - `FIRMA_KEYSTORE`: pega lo que hay en el portapapeles.
   - `FIRMA_CLAVE`: la contraseña del paso 2.

5. Guarda `mis-comics.keystore` y su contraseña **fuera de GitHub**, en dos sitios. GitHub no deja recuperar un secreto, y sin el keystore no se puede actualizar la app: habría que desinstalarla otra vez.

La primera APK con esta firma no se instala encima de la de pruebas. **Antes de desinstalar la vieja**, abre Ajustes, pulsa **Guardar copia** y comprueba que el archivo está fuera de la app (Drive, correo, ordenador). Luego desinstala, instala la nueva y pulsa **Recuperar copia**. Las siguientes ya se instalan encima.

## Base de datos

El móvil y el ordenador usan la misma API y la misma base de datos SQL, en Cloudflare (Workers y D1), dentro del plan gratis y sin tarjeta. Cada aparato guarda además una copia para funcionar sin conexión.

Se prepara una vez:

1. Crea una cuenta en [Cloudflare](https://dash.cloudflare.com/sign-up).
2. En **Workers & Pages**, crea una aplicación importando este repositorio de GitHub. Nombre: `mis-comics`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. La base de datos se crea sola.
3. En el proyecto, **Settings → Variables and Secrets**, añade un secreto (tipo *Secret*) llamado `CLAVE` con tu contraseña, de 12 letras o más. Hasta entonces la API no se abre a nadie.
4. Abre la dirección `mis-comics.….workers.dev` en el ordenador, entra en Ajustes y pon la contraseña. Ahí mismo aparece la dirección para el móvil.

Después de la primera visita, la versión de ordenador se abre también sin internet. Para instalarla, abre el menú de Chrome o Edge y elige instalar **Mis cómics**.

Cada cambio en `main` se publica solo. Ninguna copia ni contraseña debe subirse a este repositorio.

## Desarrollo

```bash
npm install
npm run dev        # en el navegador
npm test           # reglas: qué falta, preguntas, pedidos, copias
npm run android    # compila y pasa la app al proyecto de Android
```

Cada pull request comprueba que la APK se fabrica, sin publicarla. Cada cambio en `main` fabrica una APK nueva con GitHub Actions y Cloudflare publica la web y la API. Hace falta Node 24 para la parte de Android.
