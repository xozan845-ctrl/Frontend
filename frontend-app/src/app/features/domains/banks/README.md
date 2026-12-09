# banks/ — Cuentas bancarias compartidas

Cuentas bancarias para empresa y tienda del vendedor contra
`/comercio/bancos-cuentas` (ADR-68).

| Capa            | Responsabilidad                                   |
| --------------- | ------------------------------------------------- |
| `models/`       | Cuenta, payload, resumen y tipo de cuenta.        |
| `constants/`    | Tipos de cuenta y configuración de ámbito.        |
| `adapters/`     | Normalización del API (centavos), alta y edición. |
| `repositories/` | Contrato HTTP de cuentas bancarias.               |
| `services/`     | `BanksService` contra `/comercio/bancos-cuentas`. |
| `state/`        | `BanksStore` con altas, edición, borrado y saldo. |

El backend decide el ámbito según el rol (empresa o vendedor). Los ajustes de
saldo por transferencias se persisten con `PATCH` y el store no usa
`localStorage` (`R-AR-23`). La composición vive en
`features/modules/shared/banks`.
