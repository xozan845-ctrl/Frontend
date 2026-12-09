# clients/ — Cartera de clientes compartida

Dominio de **clientes** reutilizado por el workspace de empresa y el panel del
vendedor. Este feature declara `kind: 'domain'`: modelo, adaptador, store, servicios y
puertos. La página y el modal viven en `features/modules/shared/clients` (ADR-59).

| Capa            | Responsabilidad                                                               |
| --------------- | ----------------------------------------------------------------------------- |
| `models/`       | `Client`, `ClientOrder`, `ClientRecord`, KPIs y payloads.                     |
| `adapters/`     | Agregación de órdenes, KPIs, filtros, CSV y normalización del API.            |
| `repositories/` | Puertos de órdenes (`CLIENTS_DATA_SOURCE`) y clientes (`CLIENTS_REPOSITORY`). |
| `services/`     | Fuente HTTP de órdenes y `ClientsService` contra `/comercio/clientes`.        |
| `constants/`    | Paginación, umbrales, token de configuración y clave `ecom_*`.                |
| `state/`        | `ClientsStore` con derivados en `withComputed` y CRUD real.                   |
| `public-api.ts` | API de dominio para el módulo de composición y otros consumidores.            |

## Decisión

Empresa y vendedor comparten el mismo dominio (ADR-56). La composición está en
`features/modules/shared/clients` (ADR-59). El **estado** decide qué
se muestra: la fuente de datos entrega solo las órdenes del ámbito activo y la
configuración de ruta define título, miga de pan y capacidades. Empresa usa
`GET /orders/empresa`; vendedor usa `GET /orders/vendedor/mis-ventas`. Los
clientes manuales e importados viven en `/comercio/clientes` y la importación
masiva usa `/comercio/clientes/importar`. El store no usa `localStorage`
(`R-AR-23`). Los tokens ligeros de configuración viven en `shared/clients/` para
que las rutas eager no arrastren el adaptador ni el store.
