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
