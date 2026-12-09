# purchases/ — Compras, órdenes y proveedores

Dominio del módulo de compras del workspace de empresa.

| Capa            | Responsabilidad                                                              |
| --------------- | ---------------------------------------------------------------------------- |
| `models/`       | Compra, línea, orden, proveedor, preferencias de documentos y reporte.       |
| `constants/`    | Periodos, estados, pagos, tipos de costo y tamaño de página.                 |
| `adapters/`     | Normalización del API, filtros, KPIs, reporte CSV/HTML y migración heredada. |
| `repositories/` | Contrato HTTP de compras, órdenes, proveedores y documentos.                 |
| `services/`     | `PurchasesService` contra `/comercio/*`.                                     |
| `state/`        | `PurchasesStore` con historial, órdenes y preferencias.                      |

Compras, órdenes, proveedores y preferencias de documentos se leen y escriben
en `/api/v2/comercio/*` (ADR-66). El store no usa `localStorage` (`R-AR-23`). La
composición visual vive en `features/modules/company/purchases`.
