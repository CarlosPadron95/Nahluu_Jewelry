# Nahluu Jewelry

Tienda online de **Nahluu Jewelry**: joyas hechas a mano en Gran Canaria en plata 925 chapada en oro. Venta a todo el mundo, en español e inglés.

> **Estado:** fase 3 de 8 (web de la tienda). La tienda todavía no está publicada.

## Tecnologías

| Parte | Tecnología | Por qué |
| --- | --- | --- |
| Frontend | [Next.js](https://nextjs.org) 16 + TypeScript | Páginas rápidas y bien posicionadas en Google |
| Backend | [Django](https://www.djangoproject.com) 5.2 LTS + Django REST Framework | API segura y panel de administración incluido |
| Base de datos | PostgreSQL 17 | Pedidos y stock fiables |
| Pagos | Stripe Checkout integrado *(fase 5)* | Los datos de tarjeta nunca pasan por nuestro servidor |
| Alojamiento | Render (Frankfurt) | Siempre encendido, copias de seguridad automáticas |
| Calidad | pytest, Ruff, ESLint, Prettier, GitHub Actions | Ningún cambio entra sin pasar los tests |

## Estructura

```
nahluu/
├── backend/            # API y panel de administración (Django)
│   ├── apps/           # Aplicaciones de la tienda: core (común), catalog (catálogo), cart (cesta), shipping (envíos) y orders (pedidos)
│   ├── config/         # Configuración: settings por entorno, rutas
│   └── requirements/   # Librerías de Python (base, dev, prod)
├── frontend/           # Web de la tienda (Next.js)
│   ├── public/images/  # Fotos fijas de la web (portada)
│   └── src/
│       ├── app/[locale]/   # Páginas, en /es y /en
│       ├── components/     # Cabecera, pie, menú, portada, tienda, tarjetas, cesta...
│       ├── i18n/           # Idiomas y direcciones traducidas (/es/tienda ↔ /en/shop)
│       ├── messages/       # Textos de la web en español e inglés
│       └── lib/            # Conexión con la API, filtros, cesta, precios y utilidades
├── .github/            # CI (GitHub Actions) y Dependabot
└── docker-compose.yml  # Base de datos PostgreSQL para programar en local
```

## Arrancar el proyecto en local (Windows)

### Requisitos

- [Git](https://git-scm.com)
- [Python 3.13](https://www.python.org/downloads/)
- [Node.js 22 o 24 (LTS)](https://nodejs.org)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

### 1. Base de datos

```powershell
docker compose up -d
```

### 2. Backend (Django), en una terminal

```powershell
cd backend
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements/dev.txt
copy .env.example .env
```

Abre `backend/.env` y rellena `DJANGO_SECRET_KEY` con una clave nueva. Para generarla:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

Opcional: para que las fotos se guarden en Cloudinary también en local, rellena `CLOUDINARY_URL` (Cloudinary → Settings → API Keys). Si la dejas vacía, se guardan en `backend/media/`.

Para probar los pagos, rellena `STRIPE_SECRET_KEY` con la clave **secreta del entorno de prueba** de Stripe, la que empieza por `sk_test_` (Stripe → Desarrolladores → Claves de API). Si la dejas vacía, la web no puede crear pagos.

Después:

```powershell
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

- API: <http://localhost:8000/api/health/>
- Panel de administración: <http://localhost:8000/admin/>

El panel pide **verificación en dos pasos**. La primera vez, crea un código de emergencia para entrar:

```powershell
python manage.py addstatictoken TU_USUARIO
```

Entra con tu usuario, tu contraseña y ese código. Después, en **Otp_Totp → TOTP devices → Añadir**, crea un dispositivo para tu usuario, pulsa **qrcode** y escanéalo con tu app de autenticación (Google Authenticator, Microsoft Authenticator...). A partir de ahí, se entra con los 6 números de la app.

### 3. Frontend (Next.js), en otra terminal

```powershell
cd frontend
npm ci
copy .env.example .env.local
npm run dev
```

- Web: <http://localhost:3000> (lleva a `/es` o a `/en`)
- Para probar el pago, pon en `.env.local` la **clave publicable** de Stripe del entorno de prueba (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`). La clave secreta (`sk_...`) va solo en `backend\.env`.
- `npm ci` instala exactamente las versiones de `package-lock.json`. Usa `npm install` solo para añadir librerías nuevas.

### 4. Comprobaciones antes de cada commit (una sola vez)

Con el entorno virtual del backend activado, desde la carpeta raíz del proyecto:

```powershell
pre-commit install
```

## Catálogo

Desde el panel de administración se gestionan las **categorías** (la tienda abre con Collares y Pendientes), las **colecciones** y los **productos** con sus fotos.

- Textos en español e inglés. Un producto se puede guardar como borrador a medias, pero para publicarlo necesita los textos en los dos idiomas y al menos una foto.
- Los precios se escriben en euros y se guardan en céntimos, sin errores de redondeo.
- El stock controla las etiquetas «Últimas unidades» (3 o menos) y «Agotado».
- Las fotos se giran solas, se reducen a 2560 px, se guardan en WebP y **se les quitan los metadatos EXIF**, que pueden incluir la ubicación GPS de donde se hicieron.
- Las fotos se guardan en **Cloudinary**, que las sirve desde su CDN, con una carpeta por entorno (`nahluu-local`, `nahluu`) para no mezclar pruebas y fotos reales. Producción no arranca sin Cloudinary, porque el disco de Render se borra en cada despliegue.

## Web de la tienda

- **Dos idiomas con direcciones traducidas.** Las rutas son `/es/...` y `/en/...`, con su versión en cada idioma: `/es/tienda` ↔ `/en/shop`. Quien entra en `/` va al idioma de su navegador. El selector **ES · EN** lleva a la misma página en el otro idioma, con lo que vaya detrás de «?» (la búsqueda, el pedido recién pagado...).
- **Sin cookies por defecto:** el idioma va en la dirección, no en una cookie.
- **Textos** en `src/messages/es.json` y `en.json`. Un test comprueba que los dos tienen las mismas claves.
- **Cabecera y menú al estilo de las grandes joyerías:** cabecera blanca con «☰ Menú», el logo en el centro y lupa, cesta e idioma a la derecha. El menú entra desde la izquierda, deja la página borrosa detrás y despliega Tienda y Colecciones con + / −.
- **Portada:** foto grande, «La colección» con las piezas que Andrea marca como destacadas en el panel (si no hay ninguna, las 6 más nuevas), banda de arena y fila de confianza. Las fotos de la portada están en `public/images/portada/`.
- **Tienda y colecciones** (`/es/tienda`, `/es/tienda/collares`, `/es/colecciones/oceano`...): filtros por categoría, orden (destacadas, novedades, precio) y botón «Ver más piezas». Todo va en la dirección (`?sort=newest&page=2`), así que cada vista se puede compartir y el botón «atrás» funciona. En PC, barra con las categorías en fila; en móvil, barra «Ordenar por · Filtros» que abre un panel.
- **Ficha de producto** (`/es/producto/collar-marea`): galería con miniaturas, lupa al pasar el ratón y fotos a pantalla completa (con teclado; en móvil se desliza y se pellizca), cantidad hasta 10, «Añadir al carrito», apartados de descripción, materiales, cuidados y envíos, y «También te puede gustar». En móvil, barra fija abajo con el precio y «Añadir al carrito». Lleva los datos de la pieza para Google (precio, stock y fotos).
- **Buscador** (inspirado en Embrell): la lupa abre un panel blanco que tapa la cabecera, con la caja «Buscar en Nahluu», una ✕ y tres tarjetas (Ver todo, Collares, Pendientes) cuyas fotos salen solas del catálogo; la página de detrás se ve borrosa. Se cierra con la ✕, pulsando fuera o con Escape. Al pulsar Enter lleva a `/es/buscar?q=...`, con la misma rejilla, filtros y «Ver más piezas» de la Tienda. Busca en español y en inglés, sin importar acentos ni mayúsculas. Las páginas de resultados no aparecen en Google.
- **Tarjetas de producto:** etiqueta «Nuevo», «Últimas unidades» o «Agotado»; en PC, segunda foto al pasar el ratón y botón «Añadir al carrito»; en móvil, icono de bolsa sobre la foto.
- **Cesta guardada en el navegador** (`localStorage`): solo guarda qué piezas y cuántas, nunca precios. El numerito de la bolsa se actualiza al momento, también en otras pestañas.
- **Cesta lateral:** se abre al pulsar la bolsa y al añadir una pieza, y entra desde la derecha con la página borrosa detrás. Lleva las piezas con su foto, − / +, «Quitar» (pregunta antes, por si se pulsa sin querer), el subtotal, la barra del envío gratis desde 50 € (Europa), «Finalizar compra» y «Ver cesta». Nombres, fotos y precios los pide a la API de la cesta. Si una pieza se ha agotado o quedan menos unidades, la quita o la ajusta y avisa. Las unidades cambian al momento y, si se pulsa + varias veces seguidas, se manda una sola petición.
- **Página de la cesta** (`/es/cesta`, `/en/bag`): las piezas con − / + y «Quitar», y al lado un resumen con el subtotal, la barra del envío gratis y «Finalizar compra». Mientras la página arranca se ve una cesta gris, para no enseñar «Tu cesta está vacía» antes de leer la cesta guardada. Vacía, invita a ir a la tienda y enseña 4 piezas destacadas (las mismas que elige Andrea para la portada). No sale en Google.
- **Página de pago** (`/es/pagar`, `/en/checkout`): a la izquierda, el email y la dirección de envío; a la derecha (arriba en móvil), el resumen del pedido. Al elegir el país, el resumen calcula el envío, el total y el plazo de entrega, y avisa si puede haber aduana. En España, si el código postal es de Canarias, Baleares, Ceuta o Melilla, el destino se cambia solo y lo dice. Los campos se comprueban antes de enviar (y otra vez en Django); los que fallan se marcan y el foco va al primero. «Continuar al pago» crea el pedido y abre el formulario de Stripe en la misma página, con «Cambiar» para volver a los datos (el pago a medias se cierra y las piezas vuelven a la tienda). No sale en Google.
- **Confirmación** (`/es/pedido`, `/en/order`): la página a la que vuelve Stripe. Si se pagó, da las gracias, enseña el número de pedido y vacía la cesta; si el pago no se terminó, deja volver a intentarlo; si se acabó el tiempo, lleva a la cesta. No sale en Google.
- **Favicon:** la N de Cormorant Garamond (la letra del logo) en un cuadrado blanco: `app/icon.svg` y `app/favicon.ico` para la pestaña, `app/apple-icon.png` para el iPhone y `app/manifest.ts` con `public/icons/` para Android.
- **Si la API falla, la web no se rompe:** el menú sale sin categorías ni colecciones, la portada y la tienda muestran un aviso en lugar de las piezas, y todo se recupera solo en unos minutos.
- **Fotos de Cloudinary** pedidas a su tamaño justo y en el mejor formato para cada navegador (`src/lib/image-loader.ts`).
- **Accesibilidad:** enlace «Saltar al contenido», menú que se usa con teclado (Escape, tabulador) y textos para lectores de pantalla. Con «reducir movimiento» activado en el sistema, el menú aparece sin animación.

## API del catálogo

API pública de solo lectura que consume la web. Responde en español o en inglés: con `?lang=en`, o según la cabecera `Accept-Language` del navegador.

| Ruta | Qué devuelve |
| --- | --- |
| `GET /api/catalog/categories/` | Categorías con su número de productos publicados |
| `GET /api/catalog/collections/` | Colecciones visibles |
| `GET /api/catalog/collections/<slug>/` | Una colección |
| `GET /api/catalog/products/` | Productos publicados, por páginas de 24 |
| `GET /api/catalog/products/<slug>/` | Ficha completa, con todas las fotos y «También te puede gustar» |

Filtros de la lista de productos, que se pueden combinar: `category`, `collection`, `featured=true`, `new=true`, `q` (búsqueda sin tener en cuenta tildes ni mayúsculas), `ordering` (`featured`, `newest`, `price_asc`, `price_desc`), `page` y `page_size` (máximo 48).

- Los agotados siempre van al final.
- Nunca se envía el stock exacto, solo las etiquetas «Últimas unidades» y «Agotado».
- Los precios van en céntimos (`price_cents`) con su moneda (`currency: "EUR"`), y la web les da formato según el idioma.
- La lista hace siempre 3 consultas a la base de datos, haya los productos que haya, y un test lo comprueba.

## API de la cesta

La cesta se guarda en el navegador y no en el servidor. `POST /api/cart/` recibe lo que hay en ella (`{"items": [{"slug": "collar-marea", "quantity": 2}]}`) y lo compara con la tienda:

- Devuelve cada pieza con su nombre, foto, precio y unidades, el subtotal y lo que falta para el **envío gratis desde 50 €** (de momento, solo Europa).
- Quita las piezas agotadas o que ya no están publicadas, y dice cuáles son. De una pieza sin publicar no da el nombre.
- Si se piden más unidades de las que quedan, o más de 10, baja la cantidad. Nunca dice cuántas quedan: solo `max_reached`, para que la web desactive el botón «+».
- Precios y subtotal salen siempre de la base de datos: cambiar la cesta del navegador no cambia lo que se cobra.
- No usa la sesión, así que no necesita token CSRF. Admite como mucho 50 piezas distintas y hace 2 consultas a la base de datos, haya las piezas que haya.
- Si se le manda también el destino (`"destination": "FR"`), calcula el envío y el total (ver más abajo).

## Envíos

Las **zonas de envío** se crean y se cambian en el panel (*Envíos → Zonas de envío*), sin tocar código. Cada zona tiene sus destinos, el precio, el importe a partir del cual el envío es gratis (opcional), el plazo que ve el cliente en español y en inglés y si hay que avisarle de posibles impuestos de aduanas al recibir.

- Un **destino** es un país (`FR`, `DE`, `US`...), salvo España, que va en cinco partes porque el envío desde Gran Canaria es distinto: península (`ES`), Canarias (`ES-CN`), Baleares (`ES-IB`), Ceuta (`ES-CE`) y Melilla (`ES-ML`). La parte de España sale del código postal (35 y 38 → Canarias, 07 → Baleares...).
- Un destino solo puede estar en **una zona activa**: el panel no deja guardar una zona que repita destinos.
- Los nombres de los países, en español y en inglés, salen de [django-countries](https://github.com/SmileyChris/django-countries).
- `GET /api/shipping/destinations/` devuelve los destinos de las zonas activas, con su nombre y ordenados: es la lista del desplegable «País de envío».
- `POST /api/cart/` con `"destination"` devuelve el precio del envío (0 si se llega al envío gratis de la zona), el plazo, el aviso de aduanas y el total.

Para probar en local, `python manage.py crear_zonas_de_prueba` crea cuatro zonas **de prueba** con precios inventados (1, 2, 3 y 4 €). Todas se llaman «PRUEBA · ...» y el comando solo funciona con `DJANGO_DEBUG=true`, así que no llegan a producción. Allí las zonas se crean a mano en el panel con los precios de verdad.

## Pedidos y pagos

El pago se hace con **Stripe Checkout integrado en la web** (`ui_mode: embedded_page`): el formulario de pago de Stripe aparece dentro de nuestra página y los datos de la tarjeta van directos a Stripe, sin pasar por nuestro servidor.

1. `POST /api/checkout/` recibe la cesta, el email, el nombre, el teléfono (opcional), la dirección y el destino. Comprueba que la cesta no ha cambiado, que se envía a ese destino y que el código postal es de la parte de España elegida.
2. Crea el **pedido** con una «foto» de la compra (nombre y precio de cada pieza, envío, totales y dirección) y **reserva las piezas**: baja el stock bloqueando las filas de los productos, así dos clientes no pueden llevarse la misma última unidad.
3. Crea la sesión de pago en Stripe con los importes del pedido (nunca los del navegador) y devuelve su `client_secret`. Si Stripe falla, no queda ni pedido ni reserva.
4. Al terminar, Stripe vuelve a `/es/pedido?session_id=...`. `GET /api/checkout/status/` pregunta a Stripe cómo ha ido: si se pagó, el pedido pasa a **pagado**; si se acabó el tiempo (31 minutos), pasa a **caducado** y las piezas vuelven a la tienda.
5. Si el cliente pulsa «Cambiar» para corregir sus datos, `POST /api/checkout/cancel/` cierra la sesión en Stripe y el pedido caduca al momento, así sus piezas no se quedan reservadas. Un pedido ya pagado no se toca.

- Los pedidos se ven en el panel (*Pedidos*), pero no se pueden crear, cambiar ni borrar a mano.
- Cada intento de pago reserva piezas, así que hay un límite de 10 intentos por minuto.
- En los tests nunca se llama a Stripe: se usa un cliente de mentira (`apps/orders/tests/conftest.py`).

## Flujo de trabajo

La rama `main` está protegida: no admite `push` directo ni `force push`, y solo acepta cambios que hayan pasado la CI.

1. Rama nueva para cada cambio: `git switch -c feature/nombre-del-cambio`
2. Commits pequeños con [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `chore:`...)
3. `git push -u origin feature/nombre-del-cambio` y pull request en GitHub
4. Cuando la CI está en verde, se fusiona y se borra la rama

## Comandos útiles

| Qué | Dónde | Comando |
| --- | --- | --- |
| Tests del backend | `backend/` | `pytest` |
| Crear migraciones | `backend/` | `python manage.py makemigrations` |
| Aplicar migraciones | `backend/` | `python manage.py migrate` |
| Zonas de envío de prueba | `backend/` | `python manage.py crear_zonas_de_prueba` |
| Estilo del backend | `backend/` | `ruff check .` y `ruff format .` |
| Revisión de seguridad | `backend/` | `python manage.py check --deploy --settings=config.settings.prod` |
| Estilo del frontend | `frontend/` | `npm run lint` y `npm run format` |
| Tipos del frontend | `frontend/` | `npm run typecheck` |
| Tests del frontend | `frontend/` | `npm test` |
| Compilar el frontend | `frontend/` | `npm run build` |

## Seguridad

- **Panel de administración blindado:**
  - Ruta secreta configurable (`DJANGO_ADMIN_URL`).
  - **Verificación en dos pasos obligatoria** para todos, también para el superusuario: contraseña más código de la app del móvil, con códigos de emergencia de un solo uso.
  - **Bloqueo de 30 minutos tras 5 intentos fallidos** (django-axes), contado por usuario e IP real de la conexión, sin fiarse de cabeceras que se pueden falsificar.
  - Contraseñas de al menos 12 caracteres y sesiones que caducan a las 8 horas.
- **Mínimo privilegio:** el grupo «Equipo de la tienda» gestiona el catálogo y las zonas de envío y ve los pedidos, pero no puede tocar usuarios, permisos ni la seguridad. Sus permisos se definen en el código (`apps/core/groups.py`) y se aplican en cada `migrate`.
- Ninguna clave se guarda en el código: todo va en archivos `.env` (ignorados por Git) y en el panel de Render.
- Los tests nunca se conectan a servicios externos: Cloudinary se sustituye por un falso que apunta lo que recibe.
- Antes de cada commit, **gitleaks** comprueba que no se sube ninguna clave por error, y GitHub Actions lo vuelve a comprobar en todo el historial.
- La configuración de producción pasa `manage.py check --deploy` sin avisos (HTTPS obligatorio, HSTS, cookies seguras).
- La web envía cabeceras de seguridad en todas las páginas.

## Derechos

© 2026 Nahluu Jewelry. Todos los derechos reservados.

El código se muestra con fines de portfolio. No está permitido copiarlo, reutilizarlo ni distribuirlo sin permiso. La marca, las fotografías y los textos pertenecen a Nahluu Jewelry.
