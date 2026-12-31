# Pruebas de punta a punta

Recorren miCartita como lo hace una persona: crear una carta, decorarla, publicarla, leer el QR descargado y abrir el enlace. Usan Playwright y solo textos inventados.

## Cómo correrlas

```bash
cd e2e
npm ci
npm run typecheck
npm run test:support                  # las herramientas; no necesita servidor
npx playwright install chromium       # solo la primera vez
npm test                              # todo, contra E2E_BASE_URL
npm test -- --project=api             # solo la seguridad del API
```

| Variable | Para qué |
| --- | --- |
| `E2E_BASE_URL` | Dirección que se prueba: una vista previa o un servidor local. Obligatoria |
| `VITE_PUBLIC_BASE_URL` | Dirección impresa en los QR. Si falta, es `https://micartita.vercel.app` |
| `E2E_ADMIN_USERNAME` y `E2E_ADMIN_PASSWORD` | Usuario de prueba que crea cartas en esa vista previa |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Deja pasar las pruebas a una vista previa protegida. En un servidor local no hace falta |

Si falta una variable, las pruebas se detienen y dicen cuál. Como crean y publican cartas, se niegan a correr contra producción, y la vista previa debe tener su propia rama de base de datos.

El QR siempre lleva la dirección de producción, también cuando lo dibuja una vista previa. La prueba comprueba esa dirección y luego abre la misma ruta en la vista previa, que es donde existe la carta.

Vercel agrega dos cosas que tu computadora no tiene, y las pruebas las toman en cuenta: una barra de comentarios en las vistas previas, que la prueba de la demo bloquea, y un rechazo propio (400) a las direcciones con `%00`, que llega antes que el de Django (404).

En tu computadora, SQLite atiende una escritura a la vez y se queja si llegan varias juntas. Agrega `--workers=1`, o usa Postgres con `DATABASE_URL`.

Si una prueba falla en GitHub, la corrida guarda por 14 días un archivo `punta-a-punta-…` con la traza: cada paso, la pantalla y las peticiones. Descárgalo y ábrelo con `npx playwright show-trace <carpeta>/trace.zip`.

## Guiones

### 1. De la carta en blanco a la carta leída

En un celular de 390 px y en una laptop de 1280 px, con el usuario de prueba. Está en `tests/pages/letter.spec.ts`.

1. Crear una carta, elegir «Flores prensadas» y escribir el texto.
2. Agregar un sticker y una foto a mano. La foto trae la ubicación donde se tomó, como las de un celular.
3. Tocar «Decórala por mí». Lo puesto a mano sigue en su lugar.
4. Recargar la página. El borrador conserva cada elemento en su lugar.
5. Publicar con clave. Antes de hacerlo, la página avisa que no hace falta publicar para guardarla.
6. Descargar el QR en PNG y en SVG. Los dos se leen y llevan el mismo enlace de producción.
7. Abrir el enlace en otro navegador, sin sesión. La página pide la clave y no muestra nada de la carta.
8. Escribir una clave incorrecta. Aparece el error y la carta sigue cerrada.
9. Escribir la clave correcta. Se ven el texto y la foto, y la foto ya no dice dónde se tomó.
10. Volver a editar la carta. Mientras es borrador, el enlace no abre nada.
11. Cambiar la firma y publicarla otra vez. El mismo enlace pide la misma clave y muestra el cambio.

Aparte, `tests/pages/long-text.spec.ts` escribe un texto más largo que la hoja. La página avisa que una parte queda fuera y lo guarda. Al acortarlo, la firma regresa a su lugar. Si la carta se recargó antes, queda justo debajo del texto.

### 2. La demo

Sin sesión, en los mismos dos tamaños. Está en `tests/pages/demo.spec.ts`.

1. Abrir `/demo`. Se ven el título, la carta de ejemplo y el botón «Pruébala» sin desplazarse.
2. Abrir el sobre y leer la carta.
3. Tocar «Pruébala». El aviso de que nada se guarda está a la vista.
4. Escribir, decorar y publicar. El QR de muestra se lee y lleva a `/demo`.
5. Durante todo el recorrido, la página no envía nada al API ni guarda la carta en el navegador.
6. Recargar. La carta de prueba ya no está.

### 3. La portada y las cuentas

Sin sesión, en los mismos dos tamaños. Están en `tests/pages/home.spec.ts` y `tests/pages/account.spec.ts`.

1. Abrir `/`. El título y «Crear mi cuenta» se ven sin desplazarse.
2. Bajar por los cuatro pasos, cambiar de papel, abrir la carta de ejemplo y cerrarla. La página no le pide nada al API ni se mueve de lado.
3. Abrir el aviso de privacidad desde el final de la página. Empieza desde arriba y no se mueve de lado.
4. Crear una cuenta. Una contraseña corta se corrige ahí mismo.
5. La lista empieza vacía, aunque el usuario de prueba ya tiene cartas. Escribir una.
6. Salir. La lista manda a iniciar sesión.
7. Entrar con una contraseña equivocada y luego con la correcta. La carta sigue ahí.

Cada corrida crea una cuenta nueva por tamaño, y desde una misma red solo se pueden crear 10 por hora.

### 4. Seguridad

| Qué se intenta | Qué debe pasar |
| --- | --- |
| Crear, guardar, publicar, listar o subir una foto sin sesión | El API lo rechaza y no cambia nada |
| Lo mismo con sesión, pero sin el token CSRF | El API lo rechaza |
| Leer un borrador, o un enlace que no existe | La misma respuesta en los dos casos, para no revelar qué existe |
| Mandar caracteres que la base de datos no acepta | Un error normal, nunca un 500 |
| Cambiar una carta publicada | El API lo rechaza y la carta queda igual |
| Pedir la foto de una carta con clave antes de escribirla | El API la niega |
| Pedir la foto de una carta con el enlace de otra | El API responde que no existe |
| Buscar la dirección de Vercel Blob en las respuestas públicas | No aparece |
| Fallar la clave hasta el límite y luego escribir la correcta | El API sigue bloqueado hasta que pasa el tiempo |
| Escribir HTML como texto de la carta | Se ve tal cual, no se ejecuta |
| Revisar los encabezados de las respuestas públicas | Llevan `X-Robots-Tag: noindex` y `Cache-Control: private` |

Está en `tests/api/security.spec.ts`, menos lo del HTML, que se prueba en el guion 1.

Los registros se revisan aparte. Todos los textos y claves de estas pruebas llevan la marca `canario-e2e`. Al terminar se busca en los registros de la vista previa y no debe aparecer.

### 4. Los temas

Sin sesión, solo en la laptop. Está en `tests/pages/themes.spec.ts` y toma los temas de `themes/`, así que uno nuevo se prueba solo.

1. Elegir el papel en `/demo/editor` y publicar.
2. El QR se lee y conserva su adorno. Si jsQR no puede leerlo decorado, el sitio entrega uno sencillo sin fallar, y eso depende de cómo pinta el navegador: las pruebas de `frontend/` no lo notan.

## Dependencias

Viven aquí y no en `frontend/`, así que no llegan a la página.

| Paquete | Para qué | Alternativa |
| --- | --- | --- |
| `@playwright/test` | Maneja el navegador y corre las pruebas | Cypress: no abre dos sesiones separadas en una misma prueba con la misma facilidad |
| `jsqr` | Lee el QR descargado. Es el mismo lector que pide el plan | ZXing, más pesado |
| `pngjs` | Abre el PNG para dárselo a `jsqr` | sharp, que instala binarios por sistema |
| `typescript` y los tipos | Revisan el código de las pruebas | Escribirlas en JavaScript, sin esa revisión |
