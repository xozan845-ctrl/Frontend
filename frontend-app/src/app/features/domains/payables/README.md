# payables/ — Cuentas por pagar compartidas

Cuentas por pagar para empresa y tienda del vendedor contra
`/comercio/cuentas-por-pagar` (ADR-67).

| Capa            | Responsabilidad                                         |
| --------------- | ------------------------------------------------------- |
| `models/`       | Cuenta, payload, fila con vencimiento y resumen.        |
| `constants/`    | Estados y configuración de ámbito.                      |
| `adapters/`     | Normalización del API (centavos), alta y vencimiento.   |
| `repositories/` | Contrato HTTP de cuentas por pagar.                     |
| `services/`     | `PayablesService` contra `/comercio/cuentas-por-pagar`. |
| `state/`        | `PayablesStore` con altas, pago, borrado y totales.     |

El backend decide el ámbito según el rol (empresa o vendedor). El store no usa
`localStorage` (`R-AR-23`). La composición vive en
`features/modules/shared/payables`.
