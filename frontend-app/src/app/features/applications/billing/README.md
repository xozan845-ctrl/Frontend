# billing/ — Facturación de empresa

Comprobantes de venta de la empresa (ADR-23) contra `/finanzas/comprobantes`.

| Capa            | Responsabilidad                                          |
| --------------- | -------------------------------------------------------- |
| `models/`       | Factura, líneas, totales, estados y términos de pago.    |
| `constants/`    | Estados, tasa de IVA de la UI y datos de presentación.   |
| `adapters/`     | Normalización de comprobantes y payload de emisión.      |
| `repositories/` | Contrato HTTP de facturación.                            |
| `services/`     | `BillingService` contra `/finanzas/comprobantes`.        |
| `state/`        | `BillingStore`: facturas, clientes, productos y emisión. |
| `pages/`        | Listado, nueva factura y detalle imprimible.             |

La emisión crea primero la orden con `POST /orders/empresa` y luego el
comprobante con `POST /finanzas/comprobantes`; el backend calcula impuestos y
totales. La ruta vive en el workspace de empresa (`/app/empresa/facturacion`)
porque `/finanzas/*` está habilitado para `empresario`. Los fixtures quedan solo
para los specs de presentación.
