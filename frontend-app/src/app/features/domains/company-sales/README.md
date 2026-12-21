# domains/company-sales/ — Ventas y portal de empresa

Dominio de ventas de empresa, pedidos del portal y tiendas del tenant. Consume
`domains/catalog`, `domains/clients` y `domains/orders`.

- `models/`: ventas, filas, KPIs, tiendas y resúmenes del portal.
- `adapters/`: normalización de ventas, pedidos y tiendas.
- `repositories/`: puerto `COMPANY_PORTAL_REPOSITORY` y fuente de pedidos.
- `services/`: implementación HTTP y `createCompanyOrdersSource`.
- `state/`: `CompanySalesStore` y `CompanyPortalStore`.
- `constants/`: periodos, métodos de pago y tamaño de página.

La venta directa se registra con `POST /orders/empresa`: el frontend envía
`items: [{ item_id, cantidad }]`, el descuento global y el comprador cuando es
una parte válida; el backend resuelve la oferta activa de la empresa. El store
no usa `localStorage` (`R-AR-23`). La composición visual de ventas vive en
`features/modules/shared/sales`; el portal de tiendas y vendedores se consume
desde `applications/company`.

## Tarjetas de tiendas, contacto y resumen semanal

- `CompanyStore` incorpora ubicación (`address`, `city`, `department`, `country`,
  `latitude`, `longitude`) y `phone`; `adaptCompanyStoreFromBackend` los normaliza
  desde snake_case/camelCase y ubicación anidada, conservando logo y el resto del
  contrato.
- `buildStoreMapLinks` genera enlaces de Google Maps y Waze priorizando
  coordenadas, dirección de la tienda, ubicación de la empresa como respaldo o
  el nombre de la tienda. `buildStoreWhatsAppUrl` genera el enlace `wa.me` con el
  teléfono de la tienda o de la empresa como respaldo (y mensaje prellenado).
- `StoreWeekSales` incluye `orders` (pedidos registrados en la ventana, incluso
  cancelados/devueltos) y `averageTicket` (total de ventas válidas entre ventas
  válidas), que alimentan `company-store-week-chart` y las tarjetas del portal.
- `CompanyStoresLinksStore` (estado de la aplicación de empresa) deriva en
  `withComputed` los mapas de enlaces de mapas/WhatsApp por tienda, con el
  perfil de empresa como respaldo, para que la página no derive estado (R-ST-3).
