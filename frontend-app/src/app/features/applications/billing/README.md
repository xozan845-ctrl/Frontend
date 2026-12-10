# billing/ — Facturación de empresa

Comprobantes de venta de la empresa (ADR-23) contra `/finanzas/comprobantes`, con configuración fiscal y facturación electrónica (`/finanzas/configuracion-fiscal`).

| Capa            | Responsabilidad                                                             |
| --------------- | --------------------------------------------------------------------------- |
| `models/`       | Factura, líneas, totales, estados, términos de pago y configuración fiscal. |
| `constants/`    | Estados, tasa de IVA de la UI y datos de presentación.                      |
| `adapters/`     | Normalización de comprobantes y payload de emisión.                         |
| `repositories/` | Contrato HTTP de facturación.                                               |
| `services/`     | `BillingService` contra `/finanzas/comprobantes`.                           |
| `state/`        | `BillingStore`: facturas, clientes, productos y emisión.                    |
| `pages/`        | Listado, nueva factura, detalle imprimible y configuración electrónica.     |

La emisión crea primero la orden con `POST /orders/empresa` y luego el
comprobante con `POST /finanzas/comprobantes`; el backend calcula impuestos y
totales. La configuración fiscal (`/finanzas/configuracion-fiscal`) activa
facturación electrónica, PDF y proveedor; el detalle descarga el PDF desde
`/finanzas/comprobantes/:id/pdf`. La ruta vive en el workspace de empresa (`/app/empresa/facturacion`)
porque `/finanzas/*` está habilitado para `empresario`. Los fixtures quedan solo
para los specs de presentación.
