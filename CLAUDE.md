# miCartita

Web de cartas decoradas que se abren con un QR. El backend es Django con Django Ninja, el
frontend es Vue, y Vercel publica los dos en una sola dirección (`vercel.json`).

El código va en inglés y los textos de la interfaz en español de México.

## Comandos

Backend, desde `backend/`:

```bash
uv sync                              # instala
uv run manage.py migrate             # crea la base local (SQLite)
uv run manage.py createsuperuser     # tu usuario para /admin/
uv run manage.py runserver           # http://localhost:8000

uv run ruff check                    # revisa el código (ruff format lo acomoda)
uv run lint-imports                  # revisa las reglas de los módulos
uv run pytest                        # una sola prueba: uv run pytest ruta/al/archivo.py -k nombre
```

Frontend, desde `frontend/`:

```bash
npm ci                               # instala
npm run dev                          # http://localhost:5173

npm run lint                         # revisa el código y las reglas de los módulos
npm run typecheck
npm run test                         # una sola prueba: npx vitest run ruta/al/archivo.test.ts
npm run build
```

Para trabajar, deja corriendo los dos servidores y abre solo `http://localhost:5173`. Vite le
pasa a Django lo que empieza con `/api`, `/admin` y `/static`, igual que en producción.

Desde la raíz, después de cambiar una ruta de la API, un esquema o un tema:

```bash
./scripts/sync-contracts.sh          # regenera lo que depende de ellos
```

## Estructura

```text
contracts/              letter.schema.json, theme.schema.json, openapi.json
  examples/             una carta inventada por tema
themes/<id>/v<n>/       theme.json, stickers/, textures/, tapes/ y font.woff2
backend/
  config/               settings, urls, wsgi y api.py, donde cada app agrega su router
  contracts/            lee los esquemas y los temas: letter_schema() y themes()
  apps/
    letters/            cartas
    photos/             fotos
    access/             clave opcional y permiso temporal
    accounts/           usuario propio (AUTH_USER_MODEL), registro, sesión y límites de intentos
  shared/               errores, esquemas y textos que usan todas las apps
frontend/src/
  app/                  arranque, inicio y router, que junta solo las rutas de cada feature
  shared/
    api/                cliente de la API con tipos y CSRF
    contracts/          tipos de carta y tema, y las cartas de ejemplo
    themes/             getTheme(id, version) y getLatestThemes()
    letter-canvas/      el lienzo: el editor y el lector dibujan la carta con él
    envelope/           el sobre y su sello: el lector, la portada y las cuentas
    text/               frases que usan varias páginas
  features/             landing, account, privacy, reader, editor, decorate, qr, demo
scripts/                sync-contracts.sh
```

## Reglas de los módulos

import-linter y ESLint las revisan, y CI falla si alguna se rompe.

- En una app de Django, `api.py` solo recibe y responde, `services.py` escribe y `selectors.py`
  consulta. Los imports van en ese orden, y `api.py` nunca toca los modelos.
- Una app usa a otra solo por su `services.py`, nunca por sus modelos.
- `config/` conoce a las apps, y las apps no lo importan. Para los ajustes usa
  `django.conf.settings`.
- Cada carpeta de `features/` expone un `index.ts` con sus `routes`. Lo demás es interno: ni
  otra feature ni `app/` lo importan.
- `shared/` no importa nada de `features/` ni de `app/`.

## Cuentas

- El registro es abierto. Una cuenta nueva ve solo sus cartas y nunca entra a `/admin/`.
- Los topes de cartas, de fotos y de intentos están arriba en el `services.py` de cada app. Los de
  cartas y fotos no aplican a quien entra a `/admin/`.
- Una página que necesita sesión manda a `signInPath(ruta)`, que regresa a la misma página.
- Lo que el editor guarda en el navegador lleva el correo de su cuenta, para que dos personas
  puedan usar el mismo celular.
- Todavía no hay correos: una contraseña olvidada se cambia en `/admin/`.
- El aviso de privacidad (`features/privacy/`) dice qué se guarda, cuánto tiempo y quién lo recibe.
  Si un cambio mueve algo de eso, incluida una cookie, corrige el aviso y su fecha en el mismo PR.

## Contratos y temas

- `contracts/` y `themes/` son de todos. Antes de cambiarlos, explica qué y por qué, y espera
  el visto bueno de Moises.
- Estos archivos los escribe `sync-contracts.sh`. Nunca los edites a mano, y súbelos junto con
  el cambio que los movió:
  - `contracts/openapi.json`
  - `backend/contracts/files/`, porque Vercel solo publica lo que está dentro de `backend/`
  - `frontend/src/shared/**/*.generated.ts`
- Una carta guarda el `id` y la `version` de su tema, y debe verse igual para siempre. Si una
  carta publicada ya usa un tema, no edites su carpeta: cópiala a `v2` y cambia ahí.
- En una carta, `x` y `y` son el centro del elemento, de 0 a 1. `width` y `height` son
  fracciones de la hoja, `fontSize` es fracción del ancho y `sheetRatio` es alto entre ancho.
  El orden de `elements` es el orden en que se pintan y se leen.

## Dependencias

Antes de agregar una, di en el PR para qué sirve y qué alternativa hay.

## Variables

En tu computadora no hace falta ninguna.

| Variable | Dónde | Para qué |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Vercel | Firma sesiones y permisos. Sin ella, el backend no arranca en Vercel |
| `DATABASE_URL` | Vercel | Conexión a Neon. Sin ella, tu computadora usa SQLite |
| `DATABASE_URL_UNPOOLED` | Vercel | Conexión directa a Neon. Solo la usa `backend/scripts/migrate.sh`, que migra en cada despliegue |
| `BLOB_READ_WRITE_TOKEN` | Vercel | Acceso al almacén privado de las fotos. La crea Vercel al conectarlo. Sin ella, tu computadora las guarda en una carpeta |
| `E2E_ADMIN_USERNAME` y `E2E_ADMIN_PASSWORD` | Vercel, solo vistas previas | Usuario de prueba que `backend/scripts/migrate.sh` crea en cada vista previa. No existe en producción |
| `ADMIN_USERNAME` y `ADMIN_PASSWORD` | Vercel, solo producción | Crean tu usuario de `/admin/` en el siguiente despliegue, si todavía no hay ninguno. Después puedes borrarlas |
| `VITE_CONTACT_NAME`, `VITE_CONTACT_ADDRESS` y `VITE_CONTACT_EMAIL` | Vercel | Quién responde por los datos en el aviso de privacidad. Se ven en el sitio, pero no van en el repositorio, que guarda su historial para siempre. Sin ellas, producción no se publica |
| `VITE_PUBLIC_BASE_URL` | `frontend/.env` | Dirección que va en los QR. Es pública y va en el repositorio |

Todo lo que empieza con `VITE_` llega al navegador. Nunca pongas ahí un secreto.

## Privacidad

- El repositorio es público. Usa solo textos y fotos inventados, y nunca subas una carta real.
- Nunca escribas en los registros el texto de una carta, una clave o una foto.
- El contenido de una carta es texto plano. Nunca lo pintes con `v-html`.

## Permisos

Pregúntale a Moises antes de fusionar un PR, borrar datos, cambiar variables de entorno o tocar
producción.
