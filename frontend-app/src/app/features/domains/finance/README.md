# finance/ — Dominio de caja

Caja del workspace de empresa contra `/comercio/caja/*` (ADR-66): movimientos,
métodos de pago, cierres diarios, caja chica y transferencias internas.

| Capa            | Responsabilidad                                                          |
| --------------- | ------------------------------------------------------------------------ |
| `models/`       | Libro de caja, métodos, cierres, caja chica y transferencias.            |
| `constants/`    | Categorías, periodos, tamaño de página y reportes.                       |
| `adapters/`     | Normalización del API, saldo corrido, KPIs, filtros, cierres y reportes. |
| `repositories/` | Contrato HTTP de caja.                                                   |
| `services/`     | `FinanceService` contra `/comercio/caja/*`.                              |
| `state/`        | `FinanceStore`: colecciones, derivados, filtros y mutaciones.            |

## Caja / Pagos

- `cash-movements.adapter.ts`: convierte ventas cobradas en movimientos, une el
  libro manual y calcula saldo corrido, filtros y KPIs. El libro ordena por
  fecha local descendente y, dentro del mismo día, por el instante de creación
  real; las ventas sin hora usan el inicio del día local como `createdAt`, de
  modo que un movimiento manual recién creado queda siempre por delante.
- `cash-sections.adapter.ts`: métodos de pago, cierres diarios, caja chica y
  transferencias internas (incluidos sus movimientos de caja).
- `cash-report.adapter.ts`: reporte filtrado, CSV compatible con Excel y HTML
  imprimible para PDF.
- `FinanceStore` recibe las ventas mediante `setExternalCash`; no las persiste.
- Las transferencias las registra el backend: mueve bancos y crea los dos
  movimientos ligados. El store recarga el libro después de crearlas o anularlas.
- El store no usa `localStorage` (`R-AR-23`). La composición visual vive en
  `features/modules/company/finance`; la ruta provee `FinanceStore`, `BanksStore`
  y `CompanySalesStore`.
