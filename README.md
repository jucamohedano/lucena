# Lucena — galletas artesanas (prototype)

Prototype shop for handmade artisan cookies: Next.js + TypeScript +
Tailwind CSS, with Stripe Checkout in test mode. All brand content is
placeholder until real photography and copy exist.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and set your Stripe TEST secret key
   (`sk_test_…` from dashboard.stripe.com → test mode → Developers → API keys).
3. `npm run dev` → http://localhost:3000

## Try the basket flow

Pick a cookie, click **Añadir a la cesta** (or build an estuche and add it),
then open the basket panel and click **Finalizar compra**. Pay with Stripe's
test card `4242 4242 4242 4242` (any future expiry, any CVC, any name).
You'll be redirected to `/gracias`. No real money moves in test mode.

## Commands

- `npm run dev` — development server
- `npm test` — unit tests (Vitest)
- `npm run build` — production build

## Editar la tienda (para el obrador)

Toda la tienda se edita desde el panel de administración, sin tocar código:

- **Desde cualquier sitio:** https://lucena-cyan.vercel.app/keystatic
  (cuenta de GitHub; los cambios se publican solos en ~1 minuto).
- **En el obrador, con vista previa instantánea — "El Estudio":** requiere
  la web de desarrollo (`npm run dev`); abre http://localhost:3000/estudio
  para editar a la izquierda y ver la web a la derecha (guarda para ver).
- **Guía para quien edita:** https://lucena-cyan.vercel.app/como-editar

Pasos clásicos del panel local:

1. Arranca el servidor de desarrollo: `npm run dev`
2. Abre http://localhost:3000/keystatic en el navegador

Qué se edita en cada sección:

- **Productos** — cada galleta: nombre, descripción, frase sensorial, notas
  de cata, ingredientes, precio, imagen y el interruptor **Disponible**.
  Si desmarcas «Disponible», el producto aparece como «Agotado» y no se
  puede comprar (ni suelto ni dentro de un estuche).
- **Categorías** — las secciones del catálogo: nombre, descripción, orden
  y si aparecen en el menú.
- **Páginas** — páginas de texto libre (aviso legal, privacidad,
  condiciones de venta…), con contenido enriquecido.
- **Página de inicio** — titular, subtítulo, claims, historia y cita.
- **El estuche** — título, introducción y precio del estuche de doce.
- **Gracias / Cancelado** — los textos que se ven al terminar (o cancelar)
  una compra.
- **Ajustes** — nombre de la marca, pie de página, contacto y los gastos
  de envío (y el umbral de envío gratis).

**Los precios se escriben en céntimos, IVA incluido**: por ejemplo,
`850` significa 8,50 €.

Cada guardado escribe archivos en la carpeta `content/` del repositorio.
Hoy funciona en **modo local**: el panel guarda esos archivos en tu máquina,
pero no crea el commit de git por ti — alguien tiene que ejecutar
`git commit` (y publicar el cambio) después de guardar. Al desplegar se
pasará al **modo GitHub** — un único cambio de configuración en
`keystatic.config.ts` — y cada guardado del panel creará su commit
automáticamente. Los cambios se ven en la web publicada solo tras
reconstruir y desplegar (en desarrollo se ven al instante).

Recuerda: las páginas legales son borradores — revisión profesional
obligatoria antes de vender (ver «Before deploying»).

## Before deploying (deliberately not done yet)

- Replace the `Origin`-header trust in `src/app/api/checkout/route.ts`
  with an `APP_URL` env var (see final review note).
- Swap placeholder images and copy for real content.
- Las páginas legales son borradores — revisión profesional obligatoria antes de vender.
- Switch to live Stripe keys only when the above is done.
