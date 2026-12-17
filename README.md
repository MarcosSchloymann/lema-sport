# Lema Sport

Tienda online y panel interno para **Lema Sport**. Vista pública en una sola página vertical, panel con dashboard, ventas, pedidos, presupuestos y stocks.

## Cómo correrlo

En la carpeta del proyecto:

```bash
npm install
npm run install:all
npm run dev
```

- Tienda y panel: http://localhost:5173
- API: http://localhost:4000

Usuario inicial: `admin@lemasport.com` / `admin123`

## Base de datos y archivos (como Mi Dulce Cata)

Postgres + Prisma. En local se levanta con Docker; en el servidor se usa la misma `DATABASE_URL` de Postgres.

```bash
npm run db:up
npm run db:setup
```

La base local queda en el contenedor `lema-sport` (puerto 5434). Las imágenes se validan, se convierten a WEBP con Sharp y se guardan en `server/uploads/`. La base guarda solo el nombre del archivo. Planilla y tabla de talles también van a `server/uploads/`.

Si `CLOUDINARY_*` está vacío, se usa el disco. En el servidor se pueden completar esas variables, igual que en Mi Dulce Cata, sin cambiar la tienda.

`npm run db:setup` aplica migraciones, importa `server/prisma/dev.db` si todavía existe y completa el seed.

Panel: http://localhost:3000/login — `admin@lemasport.com` / `admin123`

## Deploy en Render (plan free)

Igual que Mi Dulce Cata: Render free, base en Neon e imágenes en Cloudinary. El disco de Render free se pierde al reiniciar.

1. En el proyecto Neon de Mi Dulce Cata, las tablas nuevas van al esquema `lemasport`. El esquema `public` queda para Mi Dulce Cata. La connection string tiene que incluir `schema=lemasport`.
2. En Cloudinary copiá cloud name, API key y API secret.
3. Subí este repo a GitHub.
4. En Render: **New → Blueprint** y elegí el repo (`render.yaml`). Plan Free.
5. Completá `DATABASE_URL` con la URL de Neon.
6. Completá Cloudinary. `CLOUDINARY_FOLDER` queda en `lemasport`.
7. La URL pública la toma Render sola (`RENDER_EXTERNAL_URL`).

Build: `npm run render:build`  
Start: `npm run start --prefix server`  
Health: `/api/public/health`

El servicio free se duerme a los 15 minutos y la primera visita puede tardar cerca de un minuto.

## Tablet / celular

La interfaz es táctil (botones 44px), menú horizontal en el panel y redes flotantes (WhatsApp, Instagram, Facebook y TikTok). Abrí la URL de la tablet en la misma red: `http://IP-DE-TU-PC:5173`.

## Panel

- **Stocks**: alta de artículos con foto. Categoría *Principal* es la página de inicio.
- **Footer y redes**: textos del pie fijo, enlaces de redes y vinculación de Mercado Pago.

## Carrito y Mercado Pago

En la tienda el cliente arma un carrito y genera un presupuesto. Si hay una cuenta de Mercado Pago vinculada (panel → Footer y redes), se redirige al Checkout Pro y el cobro entra en esa cuenta.

En `server/.env`:

- `APP_PUBLIC_URL`: URL pública de la tienda (ej. `http://localhost:5173`)
- `API_PUBLIC_URL`: URL de la API para el webhook (`http://localhost:4000` en local)
- `MP_ACCESS_TOKEN` / `MP_PUBLIC_KEY`: opcional, si no vinculás la cuenta desde el panel
- `MP_CLIENT_ID` / `MP_CLIENT_SECRET`: opcional, para el botón “Vincular con Mercado Pago” (OAuth)

En local el webhook de Mercado Pago no llega a `localhost`; al volver del pago se sincroniza con `payment_id`.
