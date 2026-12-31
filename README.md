# miCartita

Escribes una carta, la decoras sin saber dibujar y la entregas con un QR que parece recortado del mismo papel. Quien lo escanea ve un sobre que se abre y la carta adentro, nada más.

![Portada de miCartita: una carta que sale de su sobre, con el título «Regala una carta que se abre con un QR»](docs/screenshots/portada.webp)

| El sobre | La carta | El editor | El QR |
| --- | --- | --- | --- |
| ![Sobre cerrado con un sello de cera, junto al título de la demo](docs/screenshots/sobre.webp) | ![Carta abierta con texto manuscrito, una foto y stickers de flores](docs/screenshots/carta.webp) | ![Editor con la misma carta recién decorada](docs/screenshots/editor.webp) | ![QR con marco de papel rasgado y margaritas](docs/screenshots/qr.webp) |

Cualquiera puede crear una cuenta en [micartita.vercel.app](https://micartita.vercel.app), o probarla sin registrarse en [/demo](https://micartita.vercel.app/demo), donde nada se guarda.

## Cómo está hecha

Vue y Django viven en un solo repositorio y en un solo proyecto de Vercel, bajo el mismo dominio. Así no hay CORS que configurar y la sesión de Django funciona tal cual.

```mermaid
flowchart TB
  browser["Celular o navegador<br/>escanea, lee o edita"]
  subgraph vercel["Vercel: un proyecto, un dominio"]
    web["web: Vue 3<br/>portada, lector, editor, decorado y QR"]
    api["api: Django 5.2<br/>cuentas, cartas, fotos, acceso y admin"]
    shared["contracts/ y themes/<br/>la forma de la carta y los temas"]
  end
  neon[("Neon Postgres<br/>cartas")]
  blob[("Vercel Blob<br/>fotos privadas")]
  browser -- "las páginas" --> web
  browser -- "/api y /admin" --> api
  web --> shared
  api --> shared
  api --> neon
  api --> blob
```

### Decisiones que la definen

- **Un tema para la carta y para el QR.** Papel, tinta, letra, stickers y QR salen del mismo JSON en `themes/`. Por eso combinan sin ajustarlos a mano.
- **Un QR adornado que se comprueba antes de entregarlo.** La página lee el QR terminado antes de habilitar la descarga. Si la decoración lo rompe, usa una versión con menos adorno.
- **La carta es una lista de elementos, no una imagen ni HTML.** Cada texto, sticker, cinta o foto guarda su posición de 0 a 1 respecto a la hoja, así que se ve igual en un celular y en una laptop.
- **Una carta publicada no cambia sola.** Se congela junto con la versión de su tema. Si después cambia el tema, las cartas entregadas siguen igual. Quien la escribió puede regresarla a borrador para editarla: mientras tanto nadie la abre, y al publicarla otra vez conserva su enlace y su QR.
- **La portada usa las piezas de verdad.** La carta que se escribe, se decora, se dobla y se sella al bajar la página pasa por el mismo lienzo, el mismo decorado y el mismo sobre que las cartas reales. Quien prefiere menos movimiento ve cada escena ya terminada.
- **Cada cuenta ve solo sus cartas.** Los intentos de entrar y de registrarse se cuentan en la base de datos, sin guardar correos ni direcciones, y cada cuenta tiene un tope de cartas y de fotos.
- **Las fotos son privadas.** El API las entrega solo con el enlace de su carta y, si la carta tiene clave, después de escribirla.

### Carpetas

```text
contracts/   la forma de una carta, la de un tema y las rutas del API
themes/      un JSON por tema, con su letra, texturas, stickers y cinta
backend/     Django: letters, photos, access y accounts
frontend/    Vue: landing, account, privacy, reader, editor, decorate, qr y demo
e2e/         pruebas que recorren todo con un navegador
docs/        las capturas de este archivo
```

## Cómo correrla

Necesitas [uv](https://docs.astral.sh/uv/) y Node 22.22.2 o 24.15.0, o una versión posterior de esas dos ramas.

En una terminal, el API:

```bash
cd backend
uv sync
uv run manage.py migrate
uv run manage.py createsuperuser
uv run manage.py runserver
```

En otra, la página:

```bash
cd frontend
npm ci
npm run dev
```

Abre `http://localhost:5173`. Vite reenvía `/api` y `/admin` a Django, así que el navegador ve un solo sitio, igual que en producción. Sin configurar nada, las cartas se guardan en un archivo SQLite local.

## Comprobaciones

```bash
# en backend/
uv run ruff check
uv run ruff format --check
uv run lint-imports
uv run pytest

# en frontend/
npm run lint
npm run typecheck
npm run test
npm run build
```

Las pruebas que recorren la carta de principio a fin están explicadas en [`e2e/README.md`](e2e/README.md).
