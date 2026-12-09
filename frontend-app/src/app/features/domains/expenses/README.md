# expenses/ — Dominio de gastos

Gastos del workspace de empresa contra `/comercio/gastos` (ADR-72).

| Capa            | Responsabilidad                                                |
| --------------- | -------------------------------------------------------------- |
| `models/`       | Gasto, filtros, payload, tipos/estados y resumen.              |
| `constants/`    | Categorías, tipos, estados, formas de pago y tamaño de página. |
| `adapters/`     | Normalización del API, alta, edición, filtros y totales.       |
| `repositories/` | Contrato HTTP de gastos.                                       |
| `services/`     | `ExpensesService` contra `/comercio/gastos`.                   |
| `state/`        | `ExpensesStore` con CRUD, filtros y paginación.                |

Los gastos inmediatos se registran y se marcan como pagados en el backend. El
store no usa `localStorage` (`R-AR-23`). La composición vive en
`features/modules/company/expenses`.
