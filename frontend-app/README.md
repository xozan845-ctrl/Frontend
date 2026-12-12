# E-Commerce Frontend App 🛒

Frontend web e-commerce ("Quantum Store") desarrollado con **Angular 22**,
gestión de estado reactiva con **NgRx Signals** y diseño con **Tailwind CSS**.

> Este repositorio es **solo el frontend**. Consume el API del backend
> (gateway de Core Engine, `/api/v2`) y, de forma **independiente**, el backend
> de IA `ai_scraper_executor` (`/api/v1`, ADR-18). La arquitectura, las reglas y
> las decisiones del proyecto viven en [`docs/`](./docs).

---

## 🚀 Características Principales

- **Entrada del motor (`/`)**: la landing pública decide el recorrido y envía aquí con `?tienda=<id>`, `?vertical=<vertical>&pack=<pack>&intent=create` o `?intent=logistics`. La raíz solo resuelve el destino; sin parámetros lleva al login o al workspace de la sesión. El alta de empresa vive en `/crear-empresa` (`/crear-tienda` es alias) y el storefront es **multi-tienda** bajo `/tienda/:storeId` (ADR-15).
- **Catálogo (`/tienda/:storeId/shop`)**: navegación, filtrado por categoría/precio, orden y paginación.
- **Detalle de Producto (`/tienda/:storeId/producto/:id`)**: galería, variantes y relacionados.
- **Carrito y Checkout (`/tienda/:storeId/carrito`, `/tienda/:storeId/checkout` → `/checkout/confirmacion`)**: flujo de compra con guard de autenticación. Carrito **híbrido**: local para invitados y del servidor para compradores (se vuelca al iniciar sesión).
- **Autenticación (`/login`, `/register`, `/recuperar`)**: formularios reactivos con `AuthStore` y refresco de sesión ante `401`.
- **Cuenta (`/cuenta`)**: perfil, cambio/recuperación de contraseña y **Mis Pedidos** (`/cuenta/pedidos`, `/cuenta/pedidos/:id`).
- **Crear empresa (`/crear-empresa`)**: asistente guiado para empresarios (cuenta → empresa y primera tienda → productos → listo, ADR-16/28).
- **Clientes de empresa y vendedor (`/app/empresa/clientes`, `/app/tienda/clientes`, ADR-51/56)**: módulo compartido con KPIs, pestañas (lista, top, frecuentes, inactivos), filtros, búsqueda, alta manual e importación CSV. La empresa ve la cartera de sus órdenes y el vendedor solo la de sus propias ventas; los registros manuales se aíslan por tenant/vendedor en `localStorage` hasta que exista un endpoint backend de clientes.
- **Ventas de empresa (`/app/empresa/ventas`, ADR-54)**: centro operativo con KPIs del día/mes, clientes con pago recurrente, historial por periodo y forma de pago, y modales de **Nueva Venta** (asistente de 6 pasos) y **Venta rápida** (escáner/código y cobro). Las ventas registradas se guardan por tenant en `localStorage` hasta que Core Engine exponga el POST de ventas de empresa.
- **Vendedores de empresa (`/app/empresa/vendedores`)**: el empresario escribe solo la parte local del correo (Gmail por defecto), selecciona una tienda disponible y genera una invitación con URL corta de un solo uso (`/i/<token>`) y mensaje listo para WhatsApp. El invitado completa su registro en una landing de bienvenida.
- **Productos y servicios de empresa (`/app/empresa/productos`, ADR-52/55)**: catálogo administrable con KPIs, pestañas de productos/servicios/materia prima, búsqueda, filtros, orden, paginación, exportación CSV y modal unificado de alta/edición (precio, costo, margen, stock mínimo/máximo, garantía, marca y código de barras). Los campos que el API aún no expone se guardan por tenant en `localStorage`.
- **Workspace de tienda (`/app/tienda`, ADR-20)**: superficie de trabajo del vendedor dentro del workspace unificado. Lanzadas: **Inicio** (KPIs del día y accesos rápidos, `/app/tienda/inicio`), **Nuevo pedido** (POS con clientes, catálogo y "Pedidos recientes" en vivo por sondeo, `/app/tienda/ventas/nuevo`), **Pedidos** (lista con filtro por estado y detalle con cambio de estado, `/app/tienda/pedidos`) y **Clientes** (búsqueda por nombre/código/teléfono y alta rápida, `/app/tienda/clientes`); el resto (Productos, Inventario, Reportes, Ajustes, Ayuda) se completa por fases.
- **Facturación (`/app/tienda/facturacion`, ADR-23)**: submódulo de tienda sin shell propio; comparte el sidebar y el guard `store:manage-billing`. Incluye **Nueva factura** (cliente, información, catálogo y panel de la factura actual con IVA 15 %), **Facturas** (listado con filtro por estado) y **detalle imprimible** del comprobante. En esta fase usa datos de presentación; la lógica de emisión llega con los stores y puertos del feature. El header incluye **Facturación**: sin sesión abre el alta de **cuenta de facturador** (`/register?rol=biller`, ADR-24) y con sesión entra al submódulo.
- **Logística (`/app/logistica`, ADR-25)**: tablero visual de rutas y entregas dentro del workspace unificado: KPIs del día, **mapa de clientes y rutas** sobre OpenStreetMap (Leaflet), estado de entregas, repartidores activos y tablas de **pedidos en ruta** y **clientes del día**. El filtro por zona y la jornada son funcionales; las secciones restantes (mapa de clientes, rutas, pedidos, repartidores, zonas, incidencias, reportes, configuración) se completan por fases. En esta fase usa datos de demostración.
- **Lista de Deseos (`/tienda/:storeId/wishlist`)**: favoritos persistidos localmente.
- **Planes (`/plans`)**: selección de membresías.
- **Scraping con IA (`/ia`)**: feature independiente que consume el backend `ai_scraper_executor` (ADR-18): crear/supervisar **jobs** y **chat** por sesión (URL → radiografía → instrucciones → resultados).
- **Búsqueda** con autocompletado, **dark mode**, **PWA install banner** y página `404`.

---

## 🧩 Multi-vertical por capacidades

El backend Core Engine es **multi-vertical por capacidades** (`vertical → pack →
capacidades → features`). El frontend consume `GET /empresas/:id/features` (o el
manifiesto del negocio activo) y compone la navegación desde
`CapabilitiesStore` + `NavigationStore`; los permisos siguen siendo el
segundo filtro.

- **Onboarding**: vertical → pack → región tributaria; la empresa se crea con
  `vertical_id`, `pack_codigo`, `pack_version` y `region_tributaria`.
- **Pantallas declarativas** (`features/applications/capability-resource`):
  agenda, recursos, bloqueos, lotes/FEFO, contratos, suscripciones, mesas,
  comandas y liquidaciones se configuran con endpoint, columnas, campos y
  acciones. No hay `belleza-service` ni `farmacia-service`.
- **Fail-closed**: si el manifiesto no carga o no trae una feature, el módulo
  feature-gated no se pinta y el guard redirige al workspace del usuario.
- **Catálogo v2**: productos y servicios usan `/catalog/items?tipo=...&enriquecido=true`;
  el backend compone precio y stock desde pricing/inventory.
- **Fulfillment**: selección por línea (pickup/delivery/onsite/digital), accesos
  digitales por orden y prueba de entrega con evidencia fotográfica/firma.
- **Fidelización**: programa, tarjetas, recompensas y canjes.
- **Registros**: administración de esquemas JSON y registros por parte.
- **Edición genérica**: vehículos, recompensas, contratos, mesas y comandas se
  editan con PATCH desde la misma pantalla declarativa.

## 🧱 Fronteras de workspace

- **Workspace** = composition root + scope + guards (`platform`, `company`, `store`, `logistics`).
- **Vertical** = configuración + features del backend; no crea workspaces.
- **Dominio** = código compartido entre workspaces.
- **Rol** = permiso/capacidad; la UI compone contenedores, no ramifica por rol.

## 🛠️ Tecnologías

| Tecnología         | Descripción                                                          |
| :----------------- | :------------------------------------------------------------------- |
| **Angular 22**     | Framework principal (standalone components, lazy loading, signals)   |
| **NgRx Signals**   | Gestión de estado reactiva (`@ngrx/signals`)                         |
| **Tailwind CSS 4** | Estilos utility-first con tokens propios (`surface`, `accent`)       |
| **Leaflet**        | Mapa de rutas sobre OpenStreetMap en el módulo de logística (ADR-25) |
| **Vitest**         | Runner de pruebas unitarias y de componentes                         |
| **Playwright**     | Pruebas E2E de los flujos críticos                                   |
| **ESLint**         | Lint (incluye `templateAccessibility`)                               |
| **Prettier**       | Formato de código (`.prettierrc`)                                    |
| **TypeScript 6**   | Tipado estático                                                      |

---

## 📋 Requisitos Previos

- **Node.js**: 20 o superior (LTS compatible con Angular 22)
- **npm**: 10 o superior

---

## ⚡ Instalación y Desarrollo

```bash
git clone https://github.com/xozan845-ctrl/Frontend.git
cd Frontend/frontend-app
npm install
npm start            # http://localhost:4200
```

La aplicación se recarga al modificar los archivos fuente.

### Configuración del API

La URL base y los endpoints se configuran en
[`src/environments/environment.ts`](./src/environments/environment.ts) —desarrollo:
`http://localhost:8080/api/v2`— y
[`environment.prod.ts`](./src/environments/environment.prod.ts) —producción:
`https://api.kbcoleccion.com/api/v2`— a través de `apiConfig`
(`src/app/core/config/api.config.ts`). Con `apiUrl: ''` y `dataSource: 'api'` la
app avisa de que falta configuración; con `dataSource: 'mock'` usa datos de prueba.

El backend de IA es **independiente** y se consume por **un único endpoint** con
**CORS** (ADR-18): `aiScraperUrl` en
[`environment.ts`](./src/environments/environment.ts) /
[`environment.prod.ts`](./src/environments/environment.prod.ts). El backend debe
permitir el origen del frontend (`CORS_ORIGINS`). Si exige autenticación, la
**API key** se introduce en runtime en `/ia` (se guarda en `sessionStorage`;
**nunca** viaja en el bundle).

---

## 📜 Scripts

| Comando                                     | Descripción                                           |
| :------------------------------------------ | :---------------------------------------------------- |
| `npm start`                                 | Servidor de desarrollo en `http://localhost:4200`     |
| `npm run build`                             | Build de producción en `dist/frontend-app/browser/`   |
| `npm run watch`                             | Build de desarrollo con watch                         |
| `npm test`                                  | Pruebas unitarias/componentes con Vitest (`ng test`)  |
| `npm run e2e`                               | Pruebas E2E con Playwright                            |
| `npm run lint`                              | Lint con ESLint                                       |
| `npm run format` / `format:check`           | Formatea / verifica formato con Prettier              |
| `npm run rules:check`                       | Valida las reglas de gobernanza del repo              |
| `npm run contract:check -- --spec <export>` | Compara identidad v2 contra OpenAPI del proveedor     |
| `npm run rules:baseline`                    | Regenera la deuda aceptada del motor de reglas        |
| `npm run test:engine`                       | Tests del motor de gobernanza                         |
| `npm run og-image`                          | Regenera la imagen Open Graph por defecto             |
| `npm run deploy` / `deploy:preview`         | Despliega en Firebase Hosting (live / staging)        |
| `npm run release:check -- --tag vX.Y.Z`     | Valida tag, versiones y procedencia antes de publicar |
| `npm run release:readiness`                 | Avisa si hay cambios de artefacto sin release/tag     |
| `npm run patch` / `minor` / `major`         | Prepara el bump de versión (sin commit ni tag)        |

---

## 📁 Estructura del Proyecto

> **Estructura enterprise** (`core/` · `shared/` · `layout/` · `features/`,
> ADR-12) **aplicada**.

```text
src/
├── environments/                 # Configuración por entorno (API, flags)
└── app/
    ├── core/                     # Infraestructura transversal · SIN UI · no depende de features
    │   ├── config/               # API config (endpoints, dataSource)
    │   ├── constants/            # company info
    │   ├── models/               # helpers genéricos de respuesta de API
    │   └── services/             # SEO, configuración de tienda, notificaciones
    ├── shared/                   # Presentación/utilidades reutilizables (sin negocio)
    │   ├── directives/           # scroll-reveal, focus-trap
    │   └── ui/                   # componentes de UI reutilizables
    ├── layout/                   # Chrome de la app
    │   ├── header/
    │   └── footer/
    ├── features/                 # Dominios de negocio (clean/hexagonal)
    │   ├── account/              # pages/ (perfil, pedidos), state, services, repositories, adapters
    │   ├── ai-scraper/           # pages/ (dashboard, detalle, chat), components/, state, services, repositories, adapters, models
    │   ├── auth/                 # pages/login, pages/register, state, services, repositories, adapters, guards
    │   ├── cart/                 # pages/cart-view, pages/checkout, pages/confirmation, state, services, repositories, adapters
    │   ├── billing/              # facturación (ADR-23): shell + sidebar lazy, pages (nueva factura, facturas, detalle), components, models, adapters/fixtures
    │   ├── home/                 # pages/home, pages/root-redirect (entrada por deep link), pages/not-found
    │   ├── logistica/            # tablero de rutas y entregas (ADR-25): shell + sidebar lazy, dashboard, mapa Leaflet, store y mocks
    │   ├── plans/                # pages/plans
    │   ├── products/             # pages/, components/, state, services, repositories, adapters, models
    │   ├── stores/               # pages/create-store (asistente), components/, state, services, repositories, adapters, models
    │   ├── vendor/               # panel del vendedor (ADR-20): shell + sidebar lazy, pages (POS, pedidos, clientes), components, state, services, repositories, adapters, models
    │   └── wishlist/             # pages/wishlist, state
    ├── app.component.ts          # Componente raíz (standalone)
    ├── app.config.ts             # Providers globales (DI de repositorios)
    └── app.routes.ts             # Rutas raíz; compone los <feature>.routes.ts
```

Cada feature agrupa sus `pages/`, `components/`, `state/`, `services/`,
`repositories/`, `adapters/`, `models/`, `constants/` y `mocks/`, y expone sus
rutas en `<feature>.routes.ts`. El patrón común es **puerto** (interfaz +
`InjectionToken`) → servicio que lo implementa → adapter que normaliza la
respuesta del backend. La separación **Smart/Dumb** y las fronteras entre
features se detallan en
[`docs/rules/frontend/`](./docs/rules/frontend/README.md) y
[`docs/rules/architecture/`](./docs/rules/architecture/README.md) (ADR-12).

Cada capa documenta su contrato en su propio README:
[`core/`](./src/app/core/README.md) · [`shared/`](./src/app/shared/README.md) ·
[`layout/`](./src/app/layout/README.md) ·
[`features/`](./src/app/features/README.md) (`R-DO-7`).

---

## 📚 Reglas y documentación

- **Índice de documentación**: [`docs/README.md`](./docs/README.md).
- **Reglas del proyecto** (punto fijo): [`docs/rules/README.md`](./docs/rules/README.md).
- **Seguridad de dependencias**: actualización de `cross-spawn` y `minimatch` para restablecer el Security Gate; ver [alcance y verificación](./docs/qa/dependencias-security-gate.md).
- **Contribuciones de IA**: presentar Flowshot de antes y después al programador antes de publicar; cada PR debe incluir el informe completo adjunto o enlazado y una vista previa accesible al revisor (`R-IA-7`). Ver [regla](./docs/rules/ai/01-contribuciones.md) y [guía operativa](./docs/flowshot-windows.md).
- **Decisiones de arquitectura**: [`docs/decisiones.md`](./docs/decisiones.md).
- **Estado y evidencias** (auditoría): [`docs/rules/_meta/AUDIT.md`](./docs/rules/_meta/AUDIT.md).
- **Despliegue en Dockploy**: [`docs/dockploy-setup.md`](./docs/dockploy-setup.md).
- **Despliegue en Firebase Hosting** (staging, plan gratuito): [`docs/firebase-hosting-setup.md`](./docs/firebase-hosting-setup.md).

---

## 🏗️ Compilación para Producción

```bash
npm run build
```

Los archivos optimizados se generan en `dist/frontend-app/browser/`. El despliegue
en Dockploy se rige por [`docs/rules/cd/`](./docs/rules/cd/README.md).

Para **staging** (plan gratuito de Firebase Hosting) usa `npm run deploy` o
`npm run deploy:preview`; ver [`docs/firebase-hosting-setup.md`](./docs/firebase-hosting-setup.md).
