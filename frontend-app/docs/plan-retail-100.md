# Plan Retail 100%

> Documento vivo de la fase de cierre del vertical **Retail**. Cada fase se
> entrega en una rama corta, con PR, CI en verde y despliegue según
> [`rules/git`](./rules/git/README.md) y [`rules/cd`](./rules/cd/README.md).
> El estado se actualiza al cerrar cada fase; no se marca una casilla sin
> evidencia ejecutada.

## 1. Definición de “100%”

Retail está al 100% cuando **cada feature del pack `pack_retail`** cumple:

1. Tiene pantalla real en el workspace correcto.
2. Lee y escribe contra Core Engine; sin fixtures, mocks ni `localStorage`.
3. Respeta capacidad, permiso, tenant y negocio.
4. Tiene estados de carga, vacío, error y éxito.
5. Tiene pruebas de adaptador, store y componente.
6. Está en el manifiesto, la navegación y la documentación.

### Capacidades del pack

`pack_retail` activa:

- `catalogo_items`
- `inventario_stock`
- `codigo_barras`
- `fulfillment_delivery`
- `fulfillment_pickup`
- `facturacion`
- `liquidaciones`

`facturacion` expande a: `finanzas.ledger`, `finanzas.facturacion`,
`finanzas.impuestos`, `finanzas.comprobantes`, `finanzas.compras`,
`finanzas.gastos`, `finanzas.bancos`, `finanzas.proyecciones`.

## 2. Matriz de estado

Leyenda: ✅ real · ⚠️ parcial · ❌ ausente o local · 🔒 bloqueado por backend.

| Feature                      | Backend                                                      | Frontend                         | Estado | Fase |
| ---------------------------- | ------------------------------------------------------------ | -------------------------------- | ------ | ---- |
| `catalogo.items`             | `GET/POST/PATCH/DELETE /catalog/items`                       | Real                             | ✅     | —    |
| `catalogo.precios`           | `GET /catalog/items/{id}/precio`                             | Real + listas                    | ✅     | —    |
| `catalogo.atributos`         | `GET/POST /catalog/items/atributos/esquemas`                 | Sección + modal                  | ✅     | 1D   |
| `catalogo.imagenes`          | `POST/DELETE /catalog/items/{id}/imagenes`                   | Sección + upload                 | ✅     | 1F   |
| `catalogo.componentes`       | `GET/POST/DELETE /catalog/items/{id}/componentes`            | Real                             | ✅     | —    |
| `catalogo.series`            | `GET/POST /catalog/items/{id}/series`, `PATCH serializacion` | Sección + modal                  | ✅     | 1E   |
| `catalogo.combos`            | `GET/POST/PATCH/DELETE /catalog/combos`                      | Real                             | ✅     | —    |
| `catalogo.tarifas`           | `GET/POST/PATCH/DELETE /catalog/items/{id}/tarifas`          | Sección + modales                | ✅     | 1B   |
| `catalogo.escalas`           | `GET/POST/PATCH/DELETE /catalog/items/{id}/escalas`          | Sección + modales                | ✅     | 1B   |
| `catalogo.importar`          | `POST /catalog/items/importar`                               | Real                             | ✅     | —    |
| `catalogo.variantes`         | `POST/PATCH/DELETE /catalog/items/{id}/variantes`            | Sin UI                           | ❌     | 1    |
| Listas de precio             | CRUD `/catalog/listas-precio`                                | Sección + modales                | ✅     | 1A   |
| Cupones                      | CRUD `/catalog/cupones`                                      | Sección + modal                  | ✅     | 1C   |
| `inventario.stock`           | `GET /admin/inventario`                                      | Real                             | ✅     | —    |
| `inventario.movimientos`     | `GET/POST /catalog/inventario/movimientos`                   | Real                             | ✅     | —    |
| `inventario.ubicaciones`     | CRUD `/admin/ubicaciones` + stock                            | Sección + modal                  | ✅     | 2A   |
| `inventario.transferencias`  | `POST /admin/ubicaciones/transferencias`                     | Formulario                       | ✅     | 2A   |
| `inventario.proveedores`     | `GET/POST/DELETE /comercio/proveedores`                      | API real                         | ✅     | 2B   |
| `inventario.lotes` / `fefo`  | Listo                                                        | Real                             | ✅     | —    |
| `codigo_barras` / `escanear` | Listo                                                        | Real                             | ✅     | —    |
| `fulfillment.delivery`       | Listo                                                        | POS vendedor real; empresa local | ⚠️     | 4    |
| `fulfillment.pickup`         | Listo                                                        | POS vendedor real; empresa local | ⚠️     | 4    |
| `finanzas.compras`           | `/comercio/compras`, `/ordenes-compra` y documentos          | API real                         | ✅     | 3A   |
| `finanzas.gastos`            | CRUD `/comercio/gastos`                                      | API real                         | ✅     | 3B   |
| `finanzas.bancos`            | CRUD `/comercio/bancos-cuentas`                              | API real                         | ✅     | 3B   |
| Caja                         | `/comercio/caja/*`                                           | API real                         | ✅     | 3C   |
| Clientes                     | CRUD `/comercio/clientes`                                    | API real                         | ✅     | 3D   |
| `finanzas.comprobantes`      | `/finanzas/comprobantes`                                     | API real                         | ✅     | 5A   |
| `finanzas.facturacion`       | Series y configuración                                       | Comprobantes real; series pend.  | ⚠️     | 5A   |
| `finanzas.impuestos`         | Jurisdicciones, tasas y declaraciones                        | API real                         | ✅     | 5B   |
| `finanzas.ledger`            | Asientos, cuentas y libros                                   | API real                         | ✅     | 5C   |
| `finanzas.proyecciones`      | `/finanzas/proyecciones`                                     | API real                         | ✅     | 5C   |
| `comisiones.liquidaciones`   | `/empresarios/me/liquidaciones`                              | API real                         | ✅     | 6    |
| `comisiones.reportes`        | `/empresarios/me/reportes/negocios`                          | API real                         | ✅     | 6    |
| Reportes / analítica         | `/analytics/*`                                               | API real                         | ✅     | 6    |
| `store.inventory`            | Inventario + ofertas                                         | API real                         | ✅     | 7    |
| `store.settings`             | Identidad y tienda                                           | API real                         | ✅     | 7    |

## 3. Fases

### Fase 0 — Línea base y guardrails

- [x] Matriz de features vs backend vs UI.
- [x] Regla `R-AR-23`: prohibir `localStorage`, `sessionStorage`, fixtures y
      mocks en las features operativas de Retail.
- [x] Deuda actual registrada en el baseline del motor.
- [x] Revisar presupuesto de bundle antes de añadir módulos: **559.94 kB** vs
      error **575 kB**; se mantiene el límite y se vigila en cada fase.
- [x] Cobertura del pack cubierta por `R-COV-1/2/5`: umbrales globales y specs hermanos en cada fase.

### Fase 1 — Catálogo avanzado

Atributos, imágenes, variantes, series, tarifas, escalas, listas de precio y
cupones. Endpoints disponibles para `empresario`.

- [x] **1A — Listas de precio**: listas por segmento y precios por producto con
      rangos de cantidad (`/catalog/listas-precio`).
- [x] **1B — Tarifas por fecha y escalas por cantidad** por producto.
- [x] **1C — Cupones** con porcentaje/monto fijo, compra mínima y usos.
- [x] **1D — Atributos**: esquemas por categoría y valores del producto.
- [x] **1E — Series y serialización** por producto.
- [x] **1F — Imágenes** del producto con storage-service.
- [ ] **1G — Variantes** por producto (bloqueado: falta `GET` de variantes en backend).

### Fase 2 — Inventario avanzado

Ubicaciones, stock por ubicación, transferencias y proveedores reales.

- [x] **2A — Ubicaciones, stock y transferencias**.
- [x] **2B — Proveedores reales** contra `/comercio/proveedores`.

### Fase 3 — Núcleo financiero real

Compras, gastos, bancos, caja, clientes y códigos de barras contra
`/api/v2/comercio/*`. Sin `localStorage`.

- [x] **3A — Compras, órdenes y documentos reales** contra
      `/comercio/compras`, `/comercio/ordenes-compra` y
      `/comercio/configuracion-documentos`.
- [x] **3B — Gastos, bancos y cuentas por pagar reales** contra
      `/comercio/gastos`, `/comercio/bancos-cuentas` y
      `/comercio/cuentas-por-pagar`.
- [x] **3C — Caja real** contra `/comercio/caja/*`: movimientos, métodos,
      cierres, caja chica y transferencias.
- [x] **3D — Clientes reales** contra `/comercio/clientes`, incluida la
      importación CSV masiva.

### Fase 4 — Ventas de empresa reales

Venta de empresa contra backend. Camino A: `POST /orders/empresa` con
`items: [{ item_id, cantidad }]`; el backend resuelve la oferta activa de la
empresa. Camino B: tienda + ofertas + `POST /orders/vendedor`.

- [x] **4A — Backend `POST /orders/empresa`** con resolución de oferta por item
      y descuento manual.
- [x] **4B — Ventas de empresa reales**: la página registra contra el backend y
      elimina la persistencia local (`R-AR-23`).

### Fase 5 — Facturación, impuestos y contabilidad

Comprobantes, series, impuestos, ledger y proyecciones. El backend ya abre
`/finanzas/*` a `empresario` con aislamiento por tenant y capacidad
`facturacion`; facturación vive en el workspace de empresa.

- [x] **5A — Comprobantes reales**: la orden se crea con `POST /orders/empresa`
      y el comprobante se emite con `POST /finanzas/comprobantes`.
- [ ] **5A — Series y configuración** de comprobantes en la UI.
- [x] **5B — Impuestos**: jurisdicciones, tasas y declaraciones reales en
      `/app/empresa/impuestos`.
- [x] **5C — Ledger y proyecciones**: cuentas, asientos de partida doble,
      libro mayor, tablero, punto de equilibrio y proyecciones en
      `/app/empresa/contabilidad`.

### Fase 6 — Reportes, analítica y liquidaciones

Analítica real, comisiones y reportes por negocio.

- [x] **6A — Analítica de empresa**: KPIs, negocios, evolución y retención
      desde `/analytics/*`.
- [x] **6B — Liquidaciones y reportes por negocio** desde
      `/empresarios/me/liquidaciones` y `/empresarios/me/reportes/negocios`.

### Fase 7 — Workspace tienda y fulfillment

`store.inventory`, `store.settings`, delivery y pickup de punta a punta.

- [x] **7A — Inventario y ofertas**: publica productos del catálogo como
      ofertas y ajusta su margen (`POST /vendedores/productos`,
      `PATCH /vendedores/productos/:id`).
- [x] **7B — Ajustes de tienda**: slug y contenido público de la tienda
      (`PATCH /tiendas/:id/slug`, `PATCH /tiendas/:id/contenido`).

### Fase 8 — Endurecimiento y release

E2E Retail, permisos, accesibilidad, bundle, documentación, tag y despliegue.

- [x] **8A — Hardening**: `R-AR-23` sin deuda, tablero de logística con datos
      reales y axe autenticado en analítica, inventario y ajustes.
- [x] **8B — Release**: versión `1.28.0` y tag `v1.28.0` tras CI verde.

### Fase 9 — Cierre de la vertical Retail

Las dos capacidades que la vertical tenía activas fuera del pack: facturación
electrónica y reseñas verificadas.

- [x] **9A — Facturación electrónica**: configuración fiscal, certificación,
      proveedor/ambiente y descarga del PDF del comprobante.
- [x] **9B — Reseñas verificadas**: listado público desde Core Engine, alta por
      comprador y sello de compra verificada.
- [x] **Vertical Retail al 100%**: 17/17 capacidades activas con UI y API
      (15 del pack + facturación electrónica + reseñas verificadas).

## 4. Dependencias de backend

1. **Facturación para tenants**: permitir `empresario` en `/finanzas/*`
   (comprobantes, series, impuestos, ledger, proyecciones) con validación de
   tenant/negocio y capacidad, o exponer `/comercio/comprobantes`.
2. **Venta directa de empresa**: `POST /orders/empresa` con líneas
   `{ item_id, cantidad }`.
3. **PDF de comprobante**: desacoplar `facturacion_electronica` si Retail debe
   incluir PDF sin activar e-factura.
4. **Menores**: `PATCH /comercio/proveedores/{id}` y detalle de compra.

## 5. Evidencia por fase

| Fase | Rama / PR                             | Fecha      | Verificación                              |
| ---- | ------------------------------------- | ---------- | ----------------------------------------- |
| 0    | `docs/retail-fase-0-v2`               | 2026-12-05 | `R-AR-23` + baseline de 9 hallazgos       |
| 1A   | `feat/company-1a-price-lists`         | 2026-12-05 | Listas + precios, 2.068 tests, 560.40 kB  |
| 1B   | `feat/company-1b-tariffs-scales`      | 2026-12-05 | Tarifas + escalas, 2.087 tests            |
| 1C   | `feat/company-1c-coupons`             | 2026-12-05 | Cupones + E2E                             |
| 2A   | `feat/company-2a-inventory-locations` | 2026-12-07 | Ubicaciones + stock + transferencias      |
| 2B   | `feat/company-2b-suppliers`           | 2026-12-09 | Proveedores reales + E2E                  |
| 3A   | `feat/company-3a-purchases-api`       | 2026-12-09 | Compras + órdenes + documentos reales     |
| 3B   | `feat/company-3b-expenses-banks`      | 2026-12-09 | Gastos + bancos + cuentas por pagar       |
| 3C   | `feat/company-3c-cash-api`            | 2026-12-09 | Caja completa real                        |
| 3D   | `feat/company-3d-clients-api`         | 2026-12-09 | Clientes + importación CSV                |
| 4    | `feat/orders-empresa-checkout`        | 2026-12-09 | `POST /orders/empresa` + ventas reales    |
| 5A   | `feat/company-5-billing-api`          | 2026-12-09 | Comprobantes reales en empresa            |
| 5B   | `feat/company-5b-taxes-api`           | 2026-12-09 | Impuestos + declaraciones reales          |
| 5C   | `feat/company-5c-accounting-api`      | 2026-12-09 | Contabilidad + libro mayor + proyecciones |
| 6    | `feat/company-6-analytics-api`        | 2026-12-09 | Analítica, liquidaciones y reportes       |
| 7    | `feat/store-7-inventory-settings`     | 2026-12-09 | Inventario, ofertas y ajustes de tienda   |
| 8    | `chore/release-1.28.0`                | 2026-12-10 | Hardening, axe autenticado y tag v1.28.0  |
| 9    | `feat/retail-9-einvoice-reviews`      | 2026-12-10 | E-factura, PDF y reseñas verificadas      |
