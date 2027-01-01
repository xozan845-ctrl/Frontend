# Decisiones de Arquitectura (ADR) — frontend-ecomerce

Este archivo registra decisiones técnicas deliberadas que se apartan de lo obvio
o que cambian una regla. Cada decisión se enmarca como **ADR-XX** con estado,
contexto y consecuencias.

> **Procedencia:** los ADR previos de este archivo pertenecían al backend **Core
> Engine** (otro repositorio). Se reemplazaron por los de este frontend; el
> histórico del backend no aplica aquí.

---

## ADR-01: Flujo trunk-based (`main` + ramas cortas + tags semver)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: el proyecto heredó de Core Engine un modelo de tres entornos por
  rama (`develop → staging → main`) con promociones y backport. Este repo solo
  tenía `main` (más ramas remotas heredadas `cuba`/`hansmini`/`reestructura`),
  versiona por tags semver (`v1.0.0`, `v1.1.0`, `v1.2.1`) y lo mantiene un equipo
  pequeño.
- **Decisión**: adoptar **trunk-based**: `main` como única rama de larga vida y
  protegida; ramas cortas `tipo/ámbito-descripción` que nacen de `main` y mueren
  al mergear; releases por tag semver (`npm run patch/minor/major` ya existen);
  historial lineal (rebase).
- **Consecuencias**: menos ceremonia y ramas obsoletas; no hay un entorno de
  stage permanente (ver ADR-02). Si se necesita stage, se decide en un ADR nuevo
  y se documenta en `cd/` — no se crea una rama de larga vida por conveniencia.

---

## ADR-02: Despliegue del frontend en Dockploy (mismo VPS que Core Engine)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: el backend Core Engine ya se despliega con Dockploy en un VPS.
  El frontend necesita un destino sin montar una infraestructura nueva.
- **Decisión**: desplegar la SPA en **Dockploy**, en un **proyecto propio**
  (`frontend-ecomerce`) dentro del mismo VPS, con un environment `produccion`
  que sigue `main`. El artefacto es el build estático de Angular
  (`dist/frontend-app/browser`) servido por nginx con fallback de rutas SPA.
- **Consecuencias**: se reutiliza la operación existente; el frontend y el
  backend mantienen **proyectos separados** (no se mezclan servicios/entornos) y
  el frontend no comparte red interna con los servicios del backend. El
  `Dockerfile`/`nginx.conf` y la configuración de Dockploy quedaron a cargo del
  primer PR de despliegue (`R-CD-*`, ya entregado).

---

## ADR-03: Arquitectura Angular feature-first con NgRx Signals

- **Fecha**: 2026-10-06
- **Estado**: Aceptado (implementado) — **superado en organización por ADR-12**
  (la estructura pasa a `core/ · shared/ · layout/ · features/`; se conservan
  standalone, lazy y `signalStore`)
- **Contexto**: la app creció por dominios (`auth`, `cart`, `home`, `plans`,
  `products`, `wishlist`) y utiliza `@ngrx/signals` para estado.
- **Decisión**: organizar por **dominio** (`domains/<feature>`) + código
  transversal (`shared/`); componentes **standalone** con **lazy loading** por
  ruta; estado en `signalStore` (`withState/withComputed/withMethods/withHooks`);
  formularios **reactivos**. Es la base de `R-AR-1/5/6/7`.
- **Consecuencias**: la app no usa `NgModules` ni servicios de estado con
  `BehaviorSubject`. Los componentes delegan el cálculo en `computed` y el
  acceso a datos en stores/servicios.

---

## ADR-04: Puertos + `InjectionToken` + adapters (ACS del backend)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado (implementado)
- **Contexto**: el frontend debe consumir el API del backend Core Engine
  (`/api/v1`) pero también funcionar con mocks y ser tolerante a variaciones de
  forma de la respuesta.
- **Decisión**: definir cada dependencia externa como **interfaz + `InjectionToken`**
  (`PRODUCT_REPOSITORY`, `ORDER_REPOSITORY`, `AUTH_REPOSITORY`) implementada por
  un `service` y cableada en `app.config.ts`; normalizar toda respuesta con
  **adapters** puros (`adapt*FromBackend`) tolerantes a `camelCase`/`snake_case` y
  envelopes `{ data }`/`{ items }`/`{ results }`. Es la base de `R-AR-3/4`.
- **Consecuencias**: los componentes no conocen el shape del backend; cambiar de
  backend (o usar mocks) es cambiar el `useClass` del token. Deuda: los adapters
  usan `Record<string, any>` (`R-NC-10`) y no tienen tests (`R-U-5/6`, `G-5`).

---

## ADR-05: Estado de cliente en `localStorage` (token: deuda cerrada por ADR-10)

- **Fecha**: 2026-10-06
- **Estado**: **Superseded por ADR-10** — la deuda del token quedó **cerrada**:
  access en memoria + refresh rotativo en `sessionStorage` + purga del
  `localStorage` heredado.
- **Contexto**: carrito, wishlist, tema, reseñas y "vistos recientemente" deben
  persistir entre sesiones sin backend. El `AuthStore` también persiste
  `{ user, token }`.
- **Decisión**: persistir en `localStorage` (claves `ecom_*`) el estado **no
  sensible**; el token de sesión **no debería** persistir ahí (`R-SE-1`), pero se
  mantiene de forma temporal por compatibilidad con la implementación actual.
- **Consecuencias**: carrito/wishlist funcionan sin cuenta. La persistencia del
  token quedó registrada como deuda de seguridad en `AUDIT.md` y **ADR-10 la
  cerró** (`R-SE-1`).

---

## ADR-06: Vitest + Angular TestBed como stack de pruebas

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: Angular 22 permite el builder `@angular/build:unit-test` con
  Vitest; el proyecto ya trae `vitest` y `jsdom` en `devDependencies` y ningún
  setup de Karma.
- **Decisión**: estandarizar las pruebas en **Vitest** (con `TestBed` para
  componentes y `HttpTestingController` para servicios), en lugar de Karma/Jest.
- **Consecuencias**: `npm test` ejecuta la suite sin navegador; la cobertura se
  configurará sobre este runner (`R-COV-4`). Los ejemplos y comandos de
  `rules/test/` son de Vitest.

---

## ADR-07: Tailwind 3 + tokens de diseño y dark mode por clase

- **Fecha**: 2026-10-06
- **Estado**: Aceptado (implementado)
- **Contexto**: la UI usa Tailwind con paletas propias (`surface`, `accent`),
  tipografías (`Outfit`, `Plus Jakarta Sans`) y dark mode.
- **Decisión**: centralizar el diseño en `tailwind.config.js` (tokens) y
  controlar el tema con la clase `dark` en `<html>`, aplicada antes del bootstrap
  (`main.ts`) y persistida en `localStorage`. Es la base de `R-UX-3/5`.
- **Consecuencias**: los componentes usan las clases del token; introducir
  colores arbitrarios fuera de la paleta exige justificación en el PR.

---

## ADR-08: Reglas y documentación reescritas para el frontend

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: `docs/rules/**` y `docs/decisiones.md` eran de Core Engine
  (NestJS, microservicios, Postgres, RabbitMQ, CQRS, Dockploy multi-entorno) y
  declaraban "frontend N/A", cuando este repo **es** el frontend.
- **Decisión**: conservar la **mecánica** que funcionó (áreas con
  `README.md` + `NN-tema.md`, IDs inmutables, reglas verificables, `_meta/`
  separado, ADRs, checklist de PR) y reescribir **todo** el contenido para el
  stack real: `architecture/`, `ui/`, `security/`, `test/`, `git/`, `ci/`, `cd/`,
  `ai/` y `documentation/`.
- **Consecuencias**: se eliminaron las áreas backend inexistentes
  (`microservice/`, `gateway/`, `data/`, `db/`, `observability/`) y los
  documentos que describían otro repo. Los gates de CI/CD quedan como
  **contrato** mientras no exista pipeline; el estado real está en `_meta/AUDIT.md`.

---

## ADR-09: CSR zoneless por defecto; SSR/hidratación diferidos (no son excluyentes)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: Angular 22 permite **zoneless** (`provideZonelessChangeDetection`,
  sin `zone.js`) y también **SSR/SSG con hidratación** (incluida la incremental).
  La app ya es zoneless (no hay `zone.js` en `package.json`) y **no** tiene SSR
  (`main.ts` hace `bootstrapApplication`, sin `@angular/ssr`).
- **Decisión**: mantener **CSR zoneless** como modelo por defecto (`R-PF-7`).
  **No** se adopta SSR/SSG/hidratación por ahora; su introducción es una decisión
  futura, **medida** (SEO/LCP) y registrada en un ADR nuevo (`R-HI-6`). Las reglas
  `R-HI-*` quedan **condicionales**: solo aplican si se adopta render en servidor.
- **Clarificación**: _zoneless_ (cómo se detectan cambios) y _SSR_ (dónde se
  genera el HTML) son **ortogonales** y se pueden combinar; la elección de
  zoneless **no** obliga a renunciar a SSR, ni al contrario. Se difiere SSR por
  coste/beneficio, no por incompatibilidad.
- **Consecuencias**: sin runtime Node ni código condicionado por plataforma en el
  arranque; a cambio, se renuncia temporalmente al HTML inicial indexable (SEO),
  que se reevalúa si el negocio lo exige. La persistencia actual en
  `localStorage` (`ADR-05`) no necesita cambios mientras no haya SSR.

---

## ADR-10: Autenticación JWT en cabeceras `Authorization` (sin cookies)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: el backend Core Engine emite **JWT** (access + refresh con `jti`
  revocable, ADR-18 del backend). Se evaluó el patrón cookie `HttpOnly` para
  mitigar XSS y se decidió mantener **JWT en cabeceras**: API-first, stateless y
  sin CSRF propio de cookies.
- **Decisión**: el token viaja en la cabecera `Authorization: Bearer <jwt>`
  (interceptor). El **access token** vive **en memoria** (vida corta); el
  **refresh token** se persiste (`sessionStorage` preferido; `localStorage` solo
  con "recordarme") con **rotación** y **revocación** por `jti`. **No se usan
  cookies**. Regla: `R-SE-1`; endurecimiento: `R-SE-9`.
- **Consecuencias**: se simplifica CORS/CSRF (no hay `withCredentials` ni token
  CSRF). A cambio, el token es **legible por JS**, así que **XSS es la amenaza
  principal**; se compensa con CSP estricta, minimización de terceros,
  sanitización, TTL corto y refresh rotativo/revocable. La alternativa que
  eliminaría del todo el riesgo (cookie `HttpOnly` o BFF) queda **descartada por
  decisión**, registrada aquí.
- **Implementación (2026-10-06)**: access token **en memoria**; refresh en
  `sessionStorage` (`ecom_refresh_token`); renovación en `POST /auth/refresh`
  (`{ refresh_token }`) al iniciar la app si hay refresh persistido. Si el backend
  no devuelve refresh token, degrada a sesión **solo en memoria** (re-login al
  recargar); se purga cualquier access token heredado de `localStorage`.

---

## ADR-11: Tailwind CSS 3 → 4 (breaking, por seguridad)

- **Fecha**: 2026-10-06
- **Estado**: Aceptado
- **Contexto**: la auditoría dejó **7 advisories sin corrección en Tailwind 3**
  (`tailwindcss`, `braces`, `chokidar`, `micromatch`, `fast-glob`,
  `postcss-nested`, `postcss-selector-parser`); `braces`/`micromatch`/`fast-glob`
  aparecen como vulnerables en **todas** sus versiones, así que no hay parche
  dentro de v3 (`R-SE-5`/`R-QA-6` exigen 0 `high`). Tailwind 4 elimina ese árbol
  de dependencias.
- **Decisión**: migrar a **Tailwind CSS 4.3.3**:
  - `@tailwindcss/postcss` + `postcss.config.json` (Angular solo lee la config
    PostCSS en **JSON**, no `postcss.config.js`).
  - `src/styles.css`: `@import "tailwindcss";` + `@config "../tailwind.config.js";`
    (se reutiliza el config) + `@custom-variant dark (&:where(.dark, .dark *));`
    para el dark mode por clase.
  - Renombres oficiales v4 aplicados: `outline-none → outline-hidden`,
    `flex-grow → grow`, `flex-shrink → shrink`.
  - Se elimina `autoprefixer` (lo cubre v4) y se sustituye el `@apply` de clases
    custom (`card`, `focus-ring`) por utilidades, porque v4 `@apply` solo acepta
    utilidades.
- **Consecuencias**: `npm audit` queda en **0 vulnerabilidades**. El CSS pasa de
  ~92 kB a ~110 kB y el bundle inicial sigue bajo presupuesto (~464 kB < 500 kB).
  Es un **cambio rompiente con impacto visual** (escala de sombras/radios,
  variantes): requiere **QA visual**; revertir es volver a v3 (reintroduce los
  advisories).

---

## ADR-12: Estructura enterprise (`core/` · `shared/` · `layout/` · `features/`) y separación Smart/Dumb

- **Fecha**: 2026-10-07
- **Estado**: Aceptado (migración en curso)
- **Contexto**: la app creció con un feature-first simple (`domains/` + `shared/`)
  que ya no expresa bien las fronteras al escalar a varios equipos y dominios:
  no hay una capa explícita de infraestructura transversal (`core/`), el chrome
  visual vive dentro de un "dominio" (`domains/layout`), las piezas genéricas
  (`shared/models`, `shared/services`) se mezclan con la presentación, y cada
  feature declara sus rutas inline en `app.routes.ts`.
- **Decisión**: adoptar una estructura **empresarial por capas de primer nivel**
  y una separación explícita entre contenedores y presentacionales:
  - **`core/`** — infraestructura transversal **sin UI ni reglas de negocio**:
    tokens/config de API, adapters genéricos de envelopes, servicios de
    aplicación sin UI (SEO, configuración de tienda, notificaciones). `core/` no
    depende de `shared/`, `layout/` ni `features/`.
  - **`shared/`** — presentación y utilidades **reutilizables y sin lógica de
    negocio**: `ui/`, `directives/`, `pipes/`, `constants/`. Puede depender de
    `core/`, nunca de `features/`.
  - **`layout/`** — chrome de la aplicación (`header/`, `footer/`, drawers)
    montado por `app.component`; sin reglas de negocio.
  - **`features/<feature>/`** — dominios de negocio con **clean/hexagonal**
    interno: `pages/`, `components/`, `state/` (signal stores), `services/`,
    `repositories/` (puertos + `InjectionToken`), `adapters/`, `models/`,
    `constants/`, `mocks/`, `public-api.ts`, `public-ui.ts` y
    `<feature>.routes.ts`.
  - **Rutas por feature**: `app.routes.ts` compone con `loadChildren`/
    `loadComponent`; los features exponen su propio `<feature>.routes.ts`.
  - **Smart vs Dumb**: contenedores (páginas y componentes _smart_) inyectan
    stores/servicios y orquestan; presentacionales (_dumb_) reciben `input`,
    emiten `output` y **no** inyectan stores ni servicios de dominio.
- **Consecuencias**: se renombra `domains/` → `features/`; `layout` sube a
  `app/layout/`; las piezas genéricas se mueven de `shared/` a `core/`; se
  actualizan las reglas `R-AR-1/2/6`, se añaden `R-AR-12` (rutas por feature) y
  `R-AR-13` (frontera de `core/`), y se añade `R-SO-8` (Smart/Dumb). La migración
  se hace por PRs atómicas (código + specs + `angular.json` de cobertura), sin
  romper los gates. Revertir es volver a `domains/` + `shared/`.

## ADR-13: Configuración de despliegue en runtime (`/config.json`)

- **Contexto**: la URL base del API cambia por entorno y fijarla en
  `environment.prod.ts` obliga a recompilar el bundle. Es configuración pública
  (`R-CD-2`), no un secreto.
- **Decisión**: resolver `apiUrl` en **tiempo de ejecución** desde
  `/config.json`, generado por el contenedor a partir de `API_URL`
  (`docker-entrypoint.d/40-runtime-config.sh`). La app lo carga con
  `provideAppInitializer` antes de crear los servicios, que siguen leyendo
  `environment` (`R-AR-11`); un valor vacío conserva el fallback de
  `src/environments/`. Si el archivo falta o falla, no hay ruido en consola
  (`R-E-9`). La **tienda** no vive aquí: se resuelve por URL (ADR-15).
- **Consecuencias**: el mismo build sirve a cualquier entorno cambiando solo
  variables del contenedor (alineado con `R-CD-4`); `config.json` se versiona
  vacío como plantilla y se añade al `assetGroups` del service worker. El
  override solo se aplica en builds de producción: en `ng serve` manda
  `environment.ts` (API local), porque el CORS del API público no incluye
  `localhost`. Revertir es volver a fijar los valores en `environment.prod.ts`
  y quitar el `provideAppInitializer`.

## ADR-14: Moneda del storefront en córdobas (NIO)

- **Contexto**: Core Engine maneja montos en córdobas nicaragüenses (NIO), pero
  la UI mostraba `$` y `toFixed(2)` en 15 puntos, sin separadores locales ni
  símbolo correcto.
- **Decisión**: centralizar el formato en `core/config/currency.config.ts`
  (`Intl.NumberFormat('es-NI', { style: 'currency', currency: 'NIO' })` →
  `C$1,200.00`) y exponerlo con el pipe standalone `appCurrency`
  (`shared/pipes`). `core/` lo usa también el SEO; el pipe devuelve `''` para
  precios opcionales nulos.
- **Consecuencias**: una sola fuente de verdad para moneda y locale; cambiar de
  divisa es editar `CURRENCY`. Revertir es volver a `$` + `toFixed(2)`.

## ADR-15: Storefront multi-tienda por URL (`/tienda/:storeId`)

- **Contexto**: Core Engine es **multi-tienda (multi-tenant)**: cada vendedor
  tiene su tienda y sus ofertas, y su superficie pública es **por tienda**
  (`GET /api/v1/tiendas/:id` → `{ tienda, ofertas }`); no existe un endpoint
  público que liste tiendas. Fijar un `storeId` en `environment`/`config.json`
  ataba el frontend a una sola tienda y contradecía el modelo.
- **Decisión**: resolver la tienda **desde la URL**. Todo el storefront vive
  bajo `/tienda/:storeId` (home, `shop`, `producto/:id`, `carrito`, `checkout`,
  `wishlist`), con un `storefrontResolver` que carga la tienda y sus ofertas en
  `ProductStore` antes de activar la ruta; los componentes reciben `storeId`
  como `input` (`withComponentInputBinding`) y construyen enlaces store-scoped.
  La raíz `/` resuelve deep links de la landing (`root-redirect`); los componentes
  presentacionales reciben `storeId` por `input` (no inyectan stores, `R-SO-6`).
  Se elimina `storeId` de `environment`, `ApiConfiguration` y de
  `/config.json`, y las rutas dejan de exigir sesión para navegar (el catálogo
  es público); solo `checkout` sigue protegido y redirige a
  `/login?returnUrl=<ruta>`.
- **Consecuencias**: un mismo build sirve a todas las tiendas y el enlace de
  cada tienda se comparte (`/tienda/<id>`). Cuando el backend exponga un
  directorio público (`GET /api/v1/tiendas`), la raíz podrá poblarse con él sin
  cambiar el resto. Revertir es volver a fijar un `storeId` de configuración.
- **Actualización 2026-12-12**: la landing decide el recorrido y envía a `/`
  con `?tienda=`, `?vertical`/`?pack` o `?intent`; `root-redirect` resuelve el
  destino sin repetir el selector comercial.

## ADR-16: Alta de tienda guiada (`/crear-tienda`) con rol vendedor

- **Contexto**: Core Engine permite a un **vendedor** abrir su tienda
  (`POST /vendedores/tienda`) y publicar productos con margen
  (`POST /vendedores/productos`), pero el storefront solo permitía comprar. La
  raíz `/` (entrada multi-tienda) no ofrecía descubrimiento para vendedores.
- **Decisión**: añadir un **asistente paso a paso** en `/crear-tienda`, público
  (gestiona la cuenta en el propio flujo). Pasos: **1) Cuenta** de vendedor
  (registro con `rol: 'vendedor'`, o login), **2) Tienda** (nombre/descripción →
  `POST /vendedores/tienda`), **3) Productos** (opcional; elegir del catálogo +
  margen → `POST /vendedores/productos`), **4) Listo** (enlace a la tienda). La
  raíz `/` gana un CTA **“Crear mi tienda”** con copy que invita al registro.
- **Consecuencias**: nuevo feature `stores` (`pages/`, `components/`, `state/`
  con `StoreWizardStore`, `services/`+`repositories/` con puerto
  `STORE_REPOSITORY`, `adapters/`, `stores.routes.ts`), cableado en
  `app.config.ts`/`app.routes.ts` (R-AR-1/3/12). `RegisterData` admite `role`
  (`customer`→`comprador`, `seller`→`vendedor`). El indicador de pasos es
  presentacional (R-SO-8). Revertir es quitar la ruta y el CTA.

## ADR-17: Idioma de las rutas (términos técnicos en inglés, dominio en español)

- **Contexto**: `R-NC-12` exigía rutas "en inglés técnico" (`/shop`,
  `/product/:id`, `/checkout/confirmation`), pero el producto es de cara al
  público hispanohablante (`R-NC-7`: UI, modelos y mensajes en español) y varias
  rutas ya se habían fijado en español al introducir el storefront multi-tienda
  (`/tienda/:storeId`, ADR-15), el alta de tienda (`/crear-tienda`, ADR-16) y el
  área de cuenta (`/cuenta`, `/cuenta/pedidos`). El resultado era un mapa de
  rutas mixto sin criterio documentado, con `R-NC-12` desactualizada.
- **Decisión**: las rutas van en **`kebab-case`** y su idioma sigue el tipo de
  término:
  - **Términos técnicos consolidados** del comercio electrónico se mantienen en
    inglés: `/login`, `/register`, `/plans`, `/shop`, `/wishlist`, `/checkout`.
  - **Sustantivos de dominio** que el usuario hispanohablante identifica mejor en
    su idioma van en español: `/producto/:id`, `/carrito`,
    `/checkout/confirmacion`, `/cuenta`, `/cuenta/pedidos`, `/tienda/:storeId`,
    `/crear-tienda`, `/recuperar`.
  - La ruta comodín `**` sigue resolviendo al `not-found.component`.
- **Consecuencias**: se actualiza `R-NC-12` para reflejar el criterio (con
  respaldo de este ADR, `R-DO-2`); las rutas nuevas deben encajar en una de las
  dos categorías. **No** se renombran las rutas existentes para no romper los
  enlaces compartidos de tiendas (`/tienda/<id>`) ni el resto de la app.
  Revertir es volver a rutas 100 % en inglés y renombrar todos los enlaces.

## ADR-18: Integración con el backend de IA `ai_scraper_executor` (segunda fuente de datos)

- **Fecha**: 2026-10-09
- **Estado**: Aceptado
- **Contexto**: existe un backend **independiente** (`ai_scraper_executor`,
  NestJS + worker Crawlee/Playwright + LLM) que expone una API REST asíncrona
  bajo `/api/v1` (jobs, sesiones tipo chat, radiografía/memoria, métricas). No
  comparte dominio ni autenticación con el gateway de Core Engine; su única
  superficie de consumo es un **endpoint HTTP** con **CORS** por allowlist
  (`CORS_ORIGINS`) y, opcionalmente, cabecera `x-api-key`.
- **Decisión**: integrarlo como un **feature aislado** del frontend
  (`features/applications/ai-scraper`), consumido por HTTP a través de **un endpoint**:
  - El host vive en `environment.aiScraperUrl` (`R-AR-11`); los paths y
    constantes en `features/applications/ai-scraper/constants` (`R-AR-13`). **No** se
    reutiliza `apiUrl` (son backends distintos).
  - CORS se habilita **en el backend** (`CORS_ORIGINS=<origen del frontend>`);
    el frontend no hace proxy ni intermedia.
  - La API key (si el despliegue la exige) se aporta en **runtime** y se guarda
    en `sessionStorage` (`ecom_ai_scraper_key`); un interceptor dedicado añade
    `x-api-key` **solo** a las peticiones a `aiScraperUrl` (`R-SE-1/2/8`). Nunca
    va en el bundle.
  - El consumo sigue el patrón del frontend: **puertos + `InjectionToken`**
    (`R-AR-3`, `R-SO-4`), **adapters** tolerantes (`R-AR-4`), **signal stores**
    con **polling reactivo** (`timer` + `rxMethod`, nunca `setInterval`,
    `R-ST-5`, `R-PF-6`) y **rutas lazy** (`R-AR-12`, `R-LZ-1`).
  - Alcance "consumo completo": jobs (crear/listar/detalle/cancelar/reintentar),
    sesiones tipo chat, radiografía/memoria y métricas/salud.
- **Consecuencias**: nueva superficie `core/config/ai-scraper.config.ts` (paths),
  CSP `connect-src` ampliada al host del backend (`R-SE-9`) y cobertura de
  contrato/adapters/servicios/stores/UI. El backend debe permitir el origen del
  frontend por CORS. Revertir es quitar la ruta `/ia`, el enlace del navbar y el
  feature; el resto del storefront no se toca.

## ADR-19: Retiro de la radiografía y las métricas del frontend de IA

- **Fecha**: 2026-10-13
- **Estado**: Aceptado
- **Contexto**: el feature `ai-scraper` (ADR-18) exponía en `/ia` un panel de
  conexión, la supervisión de **jobs** y el chat de **sesiones**, más una página
  de **radiografía/memoria** y **métricas/salud**. Al pasar el chat a ser la
  superficie principal, el dashboard quedó reducido al panel de conexión y la
  radiografía y las métricas perdieron su punto de entrada, quedando sin uso.
- **Decisión**: retirar del frontend el **feature de radiografía** (página
  `/ia/radiography`, store, servicio, puerto y modelos) y el **vertical de
  métricas/salud** (store, servicio, puerto, modelos/DTO, funciones del adapter,
  fixtures y sus specs), junto con su cableado en rutas y constantes. Esto
  **reduce** los alcances declarados en ADR-18.
- **Consecuencias**: menos superficie y menos código muerto; el backend
  `ai_scraper_executor` conserva esos endpoints (el frontend solo deja de
  consumirlos). Revertir es recuperar los archivos del historial de git. La
  radiografía **del flujo de sesión** (estado `RADIOGRAPHY`) **se mantiene**.

## ADR-20: Módulo de vendedores (panel POS con pedidos en tiempo real)

- **Fecha**: 2026-10-15
- **Estado**: Aceptado
- **Contexto**: el frontend ya cubre el alta de tienda (ADR-16) y el storefront
  multi-tienda (ADR-15), pero **no** existe una superficie de trabajo del
  **vendedor**: registrar pedidos con steppers de cantidad, consultar pedidos
  recientes con su estado y gestionar clientes. Core Engine tampoco expone los
  endpoints de pedidos/clientes/stock del vendedor, así que el contrato se
  asume en el frontend con adapters tolerantes y modo `mock` mientras llega el
  backend.
- **Decisión**: crear el feature **`vendor`** (`features/applications/store/`) como extensión
  del módulo de tienda, con su mismo lenguaje visual (tokens `surface`/`accent`,
  Outfit/Plus Jakarta Sans, animaciones existentes, dark mode, `appCurrency`):
  - **Rutas** `/vendedor` (lazy vía `loadChildren`, guard de rol `vendedor`) con
    hijas `inicio`, `ventas/nuevo`, `pedidos`, `pedidos/:id` y `clientes`; las
    secciones sin fase (inventario, reportes, ajustes, ayuda) se muestran con
    estado "En construcción" en lugar de enlaces muertos (R-UX-1).
  - **Estado** por signal stores de feature provistos en la ruta (patrón
    ADR-21): `OrderDraftStore` (borrador del pedido con IVA **15 %**
    parametrizable —`VENDOR_TAX_RATE`— y persistencia en `localStorage`
    `ecom_vendor_order_draft`) y `VendorOrdersStore` (recientes, listado,
    detalle y cambio de estado).
  - **Tiempo real por polling reactivo** (`timer` + `rxMethod`, nunca
    `setInterval`, R-PF-6) cada **15 s**, pausado con la pestaña oculta; SSE/WS
    queda como opción futura y requeriría un ADR nuevo.
  - **Contrato asumido** con adapters tolerantes + fixtures de contrato (R-C-8)
    y modo `mock` (mismo patrón que `stores`); los endpoints reales quedan como
    frontera del backend (aún no expuestos).
  - "Generar cotización" se muestra **deshabilitado** hasta su fase propia
    (fuera de alcance).
- **Consecuencias**: nueva superficie **100 % lazy** (sin coste en el bundle
  inicial); el navbar gana el enlace `VENDEDOR` para cuentas de vendedor. Toda
  la lógica se prueba por la matriz de capas (adapters y contrato, servicios,
  stores y componentes) y se agregan flujos E2E del panel. Revertir es retirar
  la ruta `/vendedor`, el enlace del navbar y el feature.

## ADR-21: Provisión de infraestructura por feature en rutas lazy

- **Contexto**: `R-AR-3` fija que la composición de puertos→servicios vive en
  `app.config.ts`. Al cerrar el **presupuesto inicial** (`R-PF-1`) se movió la
  infraestructura del feature `stores` (puertos `STORE_REPOSITORY`/
  `CATALOG_REPOSITORY`, sus servicios y `StoreWizardStore`) a los `providers` de
  su ruta lazy (`loadChildren`), sacándola del bundle inicial. Eso mejora
  `R-LZ-1`/`R-PF-1`, pero se aparta de la letra de `R-AR-3`.
- **Decisión**: para features **lazy y autocontenidos** cuya infraestructura no
  se comparte con el resto de la app, la composición de sus puertos puede vivir
  en los `providers` de su ruta (`<feature>.routes.ts`), no en `app.config.ts`.
  Los puertos **transversales** (auth, cart, products) siguen en `app.config.ts`.
- **Consecuencias**: la infraestructura del feature viaja en su chunk lazy
  (menor bundle inicial y mejor frontera de feature). Se actualiza `R-AR-3` para
  reflejarlo. Revertir es volver a declarar esos `provide` en `app.config.ts`.
- **Nota de numeración**: este ADR se registró originalmente como un segundo
  `ADR-18`; al cerrar la deuda documental (12ª auditoría) se renumeró a
  **`ADR-21`** —primer número libre tras `ADR-20`— sin tocar `ADR-19`/`ADR-20`,
  que ya tenían referencias (R-DO-2).

## ADR-22: Acceso visible al panel de vendedor (enlace siempre visible + alta guiada)

- **Fecha**: 2026-10-19
- **Estado**: Aceptado
- **Contexto**: ADR-20 añadió el enlace `VENDEDOR` al navbar **solo para cuentas
  de vendedor**. Un comprador o un visitante anónimo no encontraba ninguna
  entrada al panel desde la interfaz, aunque el `vendorGuard` ya resuelve el
  acceso (anónimo → `/login`, comprador → `/crear-tienda`) y el alta de tienda
  permite crear la cuenta de vendedor (ADR-16). El módulo quedaba indescubrible.
- **Decisión**: el enlace "Vendedor" del navbar (desktop y móvil) se muestra
  **siempre** y apunta a `/vendedor/inicio`; el `vendorGuard` sigue siendo la
  única autoridad de acceso. El login detecta la intención de vendedor (cuando
  `returnUrl` vive bajo `/vendedor`) y ofrece el alta con rol vendedor
  (`/register?rol=seller`, que el registro traduce a `role: 'seller'`), de modo
  que un visitante sin cuenta crea una cuenta de vendedor y entra al panel en un
  solo recorrido.
- **Consecuencias**: el navbar deja de depender del rol para el enlace y el
  recorrido se cubre con E2E (`R-E-21`). El contrato del alta
  (`RegisterData.role`) se reutiliza sin cambios de backend (`rol: 'vendedor'`
  en el registro real). `ADR-20` mantiene su decisión sobre guard y rutas; esta
  decisión sustituye únicamente su consecuencia sobre la visibilidad del enlace.
  Revertir es restaurar la condición de rol en las dos variantes del enlace.
  **Actualización (ADR-26)**: el registro real envía `rol: 'empresario'` y el
  guard acepta `empresario` y `vendedor`.

## ADR-23: Módulo de facturación visual (feature independiente)

- **Fecha**: 2026-10-19
- **Estado**: Aceptado — **fase visual** (la lógica de emisión queda para una
  fase posterior)
- **Contexto**: el panel del vendedor (ADR-20) ya cubre pedidos, clientes y POS,
  pero no existe una superficie de **facturación**. El diseño de referencia es
  el mismo lenguaje visual del POS de la tienda (sidebar oscuro, cards, chips,
  panel de totales), por lo que conviene extenderlo sin duplicar la lógica de
  pedidos. Se pidió expresamente construir **primero la parte visual**.
- **Decisión**: crear el feature **`features/applications/billing/`** como módulo
  independiente, cargado de forma perezosa desde `app.routes.ts` bajo
  `/facturacion` (R-AR-12, R-LZ-1):
  - **Rutas**: `/facturacion/nueva` (POS de facturación), `/facturacion/facturas`
    (listado con filtro por estado) y `/facturacion/facturas/:id` (detalle
    imprimible). `''` redirige a `nueva`.
  - **Shell propio** (`pages/billing-shell/`) con sidebar oscuro que replica el
    del vendedor, marca la sección activa y muestra las secciones sin fase como
    "Pronto" (R-UX-1). El sidebar del vendedor gana el enlace **Facturación**.
  - **Presentación pura**: componentes _dumb_ con `input`/`output` (R-SO-8),
    páginas contenedoras con estado local de UI, fixtures en
    `adapters/fixtures/billing.fixture.ts` y cálculo de totales como función
    pura (`calculateInvoiceTotals`, IVA 15 %).
  - **Alcance visual**: cliente, información (fecha y condición de pago),
    catálogo con stock y panel "Factura actual" con totales, listado filtrable y
    comprobante con `@media print`. Las acciones de emisión y guardado muestran
    un aviso de "vista de diseño" en lugar de llamar al backend.
- **Consecuencias**: el feature no incluye todavía puertos, servicios HTTP,
  stores ni guard de rol; la ruta es navegable para revisar el diseño y se
  protegerá con el guard de vendedor al conectar la lógica (R-SE-6). El bundle
  inicial no crece (todo el módulo viaja en chunks lazy) y el módulo se prueba
  con specs de componentes/páginas y sus fixtures (R-CP-1, R-CP-2). Revertir es
  retirar la ruta `/facturacion`, el enlace del sidebar del vendedor y el
  feature.

> **Nota (2026-11-06):** facturación dejó de ser un workspace independiente.
> Vive como submódulo de tienda en `/app/tienda/facturacion`, comparte el shell
> y el guard de tienda, y ya no existe `billing-shell`.

## ADR-24: Acceso a facturación desde el header y alta de cuenta de facturador

- **Fecha**: 2026-10-19
- **Estado**: Aceptado
- **Contexto**: el módulo de facturación (ADR-23) solo era accesible por URL o
  desde el sidebar del vendedor. Se necesita una entrada visible en el **header**
  y un recorrido de alta específico para una **cuenta de facturador**. Core
  Engine solo distingue los roles `comprador` y `vendedor`; no existe aún un rol
  `facturador` en el contrato del backend.
- **Decisión**:
  - El navbar (desktop y móvil) añade el enlace **Facturación**. Sin sesión
    apunta a `/register?rol=biller&returnUrl=/facturacion/nueva`; con sesión
    apunta directo a `/facturacion/nueva`.
  - `RegisterData.role` admite `biller`. El servicio de autenticación lo envía
    al backend como `rol: 'vendedor'` (una cuenta de facturador es una cuenta de
    vendedor con acceso a facturación) hasta que exista un rol propio en el
    contrato.
  - El formulario de registro reconoce `rol=biller`, muestra el título
    **Facturador**, un aviso de contexto y, tras autenticarse, vuelve al
    `returnUrl` (o a `/facturacion/nueva` si no viene).
- **Consecuencias**: el alta funciona con el contrato actual del backend sin
  cambios de API; el rol `facturador` queda como etiqueta de producto y se
  podrá separar cuando el backend lo exponga (solo cambia el mapeo del payload).
  La ruta de facturación sigue sin guard en la fase visual; al conectar la lógica
  se protegerá con un guard que acepte vendedor/facturador (R-SE-6). Revertir es
  quitar el enlace del navbar y la intención `biller` del formulario.
  **Actualización (ADR-26)**: el alta traduce `biller` a `rol: 'empresario'`
  (no `vendedor`), que es el rol registrable del contrato real.

## ADR-25: Módulo de logística visual (tablero de rutas y entregas)

- **Fecha**: 2026-10-20
- **Estado**: Aceptado — **fase visual** (la lógica de rutas y entregas queda
  para una fase posterior)
- **Contexto**: se necesita una superficie de **logística** para monitorear
  clientes, rutas, repartidores y entregas. Core Engine aún no expone endpoints
  de rutas, repartidores ni entregas, y el pedido explícito es construir primero
  el **diseño** con fidelidad al boceto aprobado. El lenguaje visual es el mismo
  del panel del vendedor (ADR-20) y de facturación (ADR-23): shell con sidebar
  oscuro, tarjetas, chips y tablas.
- **Decisión**:
  - Crear el feature **`features/applications/logistica/`** cargado de forma perezosa bajo
    `/logistica` (R-AR-12, R-LZ-1), con shell propio y entrada visible en el
    navbar (desktop y móvil).
  - **Rutas**: `/logistica/dashboard` (tablero) y las secciones del sidebar
    (`mapa-clientes`, `rutas`, `pedidos`, `repartidores`, `zonas`,
    `incidencias`, `reportes`, `configuracion`) como páginas "En construcción"
    reales (R-UX-1) con SEO propio (R-UX-6). `''` redirige a `dashboard`.
  - **Mapa**: Leaflet 1.9 + teselas de **OpenStreetMap** (R-SE-7: proveedor
    externo justificado; sin API key ni datos de usuario en la URL). El JS viaja
    en el chunk lazy del tablero y el CSS se carga como asset al montar el panel,
    para no tocar el bundle inicial (R-PF-1). La CSP de `index.html` y
    `nginx.conf` autoriza únicamente `tile.openstreetmap.org` en `img-src`.
  - **Datos de demostración**: `mocks/logistica.mocks.ts` replica los valores
    del boceto; `LogisticaDashboardStore` (provisto en la ruta, ADR-21) simula la
    latencia de carga, expone estados de carga (R-UX-1) y deriva filtros y
    totales en `withComputed` (R-ST-3). El filtro de zona y la jornada son
    funcionales; el resto de acciones son visuales.
  - **Presentación pura**: componentes _dumb_ con `input`/`output` y
    `data-testid` (R-SO-8, R-CP-2), con specs de componente y de store. La página
    "En construcción" se promueve a `shared/ui/coming-soon/` porque ahora tiene
    dos consumidores reales (vendor y logística, R-SH-3).
- **Consecuencias**: el módulo es navegable y revisable sin backend; al conectar
  la lógica se sustituyen los mocks por puertos HTTP y se protege con el guard
  correspondiente (R-SE-6). El CSS global de Tailwind crece ~5 kB y el bundle
  inicial queda en **507.72 kB**, por encima del presupuesto de aviso de 500 kB
  (ya excedido en `main` con 501.04 kB); el aviso no bloquea el build (el error
  está en 1 MB) y el recorte del inicial se registra como deuda aparte para no
  mezclar un refactor global con este módulo (R-IA-6). Revertir es retirar la
  ruta `/logistica`, el enlace del navbar y el feature.

---

## ADR-26: Consumo del contrato real de autenticación (`/api/v1/auth`)

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: el frontend venía consumiendo una versión **asumida** del
  contrato de auth (payload `rol: 'vendedor'`, envelope `{ data }`, sin
  `expira_en`). El OpenAPI público de Core Engine y el código de
  `identity-service` confirman otro contrato: el alta pública solo admite
  `empresario` o `comprador`; la sesión devuelve `access_token`,
  `refresh_token`, `expira_en` y `usuario`; y existen endpoints que el frontend
  aún no consumía (`crear-usuario`, `vincular-personal`). Además, el panel del
  vendedor debe aceptar al **empresario**, que es el rol que crea la empresa y
  la tienda.
- **Decisión**:
  - `RegisterData.role` conserva las intenciones de producto (`customer`,
    `seller`, `biller`), pero el payload traduce `seller`/`biller` a
    **`empresario`** y el resto a **`comprador`**. Esto sustituye el mapeo a
    `vendedor` de ADR-22/ADR-24.
  - La detección interna de vendedor (`isSellerRole`) acepta `empresario` y
    `vendedor`; la usan el `vendorGuard` y el asistente de alta de tienda.
  - El puerto `AuthRepository` consume **toda** la superficie `/auth`:
    `registro`, `login`, `refresh`, `logout`, `me`, `restablecer-contrasena`,
    `cambiar-contrasena`, `crear-usuario` y `vincular-personal`.
  - `crear-usuario` y `vincular-personal` se exponen en `AuthService`/`AuthStore`
    para las futuras pantallas de administración y logística; no se añade UI en
    este cambio.
  - El adapter normaliza `tenant_id`/`personal_id` a `tenantId`/`personalId` y
    sigue tolerando envelopes heredados (`R-AR-4`).
- **Consecuencias**: el login, refresh, logout y `me` funcionan contra el
  gateway actual. El alta con `empresario` exige que `identity-service` esté
  construido con el cambio de roles de ADR-25 del backend; una imagen anterior
  rechaza `empresario` y acepta `vendedor`. El alta de tienda sigue necesitando
  `POST /empresas` antes de `POST /vendedores/tienda` (tenant activo), que se
  abordará al conectar el dominio de empresas. Revertir es volver a mapear
  `seller`/`biller` a `vendedor` y retirar los dos métodos nuevos del puerto.

## ADR-27: Gestión de empresas (tenant comercial) en el frontend

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: Core Engine incorporó las empresas como tenant comercial
  (ADR-25 del backend): la empresa agrupa tienda, vendedores, participación y
  modalidad logística. El frontend no tenía dominio de empresas y el alta de
  tienda fallaba contra el backend real porque el JWT del empresario recién
  registrado no incluía `tenant_id`.
- **Decisión**:
  - Nuevo feature lazy **`features/applications/company/`** con modelos, adapter, puerto
    (`COMPANY_REPOSITORY`), servicio HTTP y `CompanyStore` (R-AR-3, R-AR-4).
  - Se consumen los cuatro endpoints del contrato: alta (`POST /empresas`),
    consulta (`GET /empresas/:id`), cambio de modalidad
    (`PATCH /empresas/:id/logistica`) y alta de vendedor
    (`POST /empresas/:id/vendedores`).
  - La página **`/vendedor/empresa`** vive bajo el shell del vendedor y su
    `vendorGuard`; muestra el alta al empresario sin empresa, la ficha de la
    empresa, el cambio de modalidad y el alta de vendedores con participación.
    Un vendedor solo ve la ficha en modo lectura.
  - Tras crear la empresa el `CompanyStore` **renueva la sesión**
    (`AuthStore.refreshTokenOnce`): el backend actualiza rol/`tenant_id` del
    usuario y el JWT anterior no lleva el tenant que exige
    `POST /vendedores/tienda`.
  - El identificador de la empresa activa se toma del `tenant_id` del usuario
    normalizado por el adapter de auth (ADR-26). La lista de vendedores se
    limita a los creados en la sesión porque el contrato público no expone un
    listado de vendedores de la empresa.
- **Consecuencias**: el empresario puede crear y configurar su empresa sin
  salir del panel; el alta de tienda ya dispone de `tenant_id` tras el refresh.
  **Actualización (ADR-28)**: la creación de empresa ya está encadenada dentro
  del paso 2 del asistente `/crear-tienda`. Queda pendiente editar el
  nombre/estado de la empresa cuando el contrato lo permita. Revertir es retirar
  el feature, la ruta y el ítem del sidebar.

## ADR-28: Onboarding encadenado empresa → tienda → ofertas

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: el asistente `/crear-tienda` registraba la cuenta y creaba la
  tienda, pero el backend exige que el JWT del empresario lleve `tenant_id`
  (`POST /vendedores/tienda`) y que cada oferta incluya `tienda_id`
  (`POST /vendedores/productos`). Sin ese encadenado el onboarding fallaba
  contra el backend real.
- **Decisión**:
  - El paso 2 del asistente pasa a llamarse **Negocio** y agrupa los datos de la
    empresa (nombre + modalidad logística) y de la tienda. Si el usuario ya
    tiene `tenant_id`, la sección de empresa no se muestra.
  - `StoreWizardStore` orquesta el alta: crea la empresa
    (`POST /empresas`), **renueva la sesión** para obtener el nuevo JWT con
    tenant y solo entonces crea la tienda (`POST /vendedores/tienda`). Si el
    alta de empresa falla, no se crea la tienda; si la tienda falla después, el
    reintento omitie la empresa ya creada.
  - El nombre de la empresa es opcional en el formulario: si se deja vacío se
    usa el nombre de la tienda.
  - `publishOffer` incluye `tienda_id`, `producto_id` y `precio_venta` en el
    payload de publicación. La oferta nueva sugiere un precio 15 % superior al
    precio base y no permite guardar menos del 115 %, redondeado hacia arriba
    al centavo.
- **Consecuencias**: el recorrido cuenta → empresa → tienda → productos funciona
  con el contrato real. El wizard gana una dependencia explícita del puerto
  `COMPANY_REPOSITORY` (provisto en la ruta lazy) y el `StoreWizardStore`
  depende de `AuthStore` para renovar la sesión. Revertir es volver a un paso 2
  de solo tienda y retirar `tienda_id` del payload de ofertas.

## ADR-29: Ofertas del vendedor (listado y precio de reventa)

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: la sección **Productos** del panel era una página "En
  construcción". Core Engine ya expone el contrato de ofertas:
  `GET /vendedores/me/ofertas` (`PaginaOfertasResponseDto`) y
  `PATCH /vendedores/productos/:id`. El contrato ahora recibe el precio de
  reventa explícito en lugar de un margen comercial.
- **Decisión**:
  - Nuevo `VendorOffersStore` y página `pages/products` con el puerto
    `VENDOR_OFFER_REPOSITORY`/`VendorOfferService`, provistos en la ruta lazy de
    `productos`.
  - La página lista las ofertas paginadas con stock, precio base y precio de
    reventa; permite editar el precio por fila y refrescar.
  - El listado y la actualización pasan por un adapter tolerante
    (`VendorOffer`) que normaliza precios string/número y la paginación
    (`items`, `total`, `pagina`, `limite`, `paginas`).
  - El precio sugerido es 115 % del precio base; la edición local exige como
    mínimo ese valor, redondeado hacia arriba al centavo, antes de llamar al
    backend y reemplaza la fila con la oferta devuelta por `PATCH`.
- **Consecuencias**: el panel deja de tener una sección muerta y el vendedor
  puede ajustar precios sin salir de la lista. La página no consulta
  `GET /vendedores/me/productos` (endpoint asumido del POS); usa únicamente el
  contrato público de ofertas. Revertir es restaurar la página "En
  construcción" y retirar el store, el servicio y el ítem de fixtures E2E.

## ADR-30: Ficha de la tienda pública en el storefront

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: `ProductService.getStorefront` ya consumía `GET /tiendas/:id`
  (`TiendaPublicaResponseDto`), pero la página del catálogo ignoraba `tienda` y
  mostraba un título editorial fijo ("Tienda Completa"). El contrato sí devuelve
  el nombre y la descripción de la tienda, y el backend es multi-tienda.
- **Decisión**:
  - El catálogo público muestra `tienda.nombre` como título y
    `tienda.descripcion` como subtítulo, con un fallback editorial cuando la
    tienda no trae datos.
  - Se versiona un fixture de `TiendaPublicaResponseDto` (incluye `empresa_id`,
    `propietario_usuario_id`, `participacion_porcentaje` y ofertas con precios
    decimales) y un test de contrato del adapter.
  - El E2E del storefront verifica que el nombre y la descripción de la tienda
    salen del endpoint público.
- **Consecuencias**: el storefront deja de ser genérico y usa la identidad real
  de cada tienda sin peticiones adicionales (la ficha llega en la misma
  respuesta que las ofertas). Revertir es volver al título fijo y retirar el
  fixture/test de contrato.

## ADR-31: Ficha de la tienda del vendedor

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: `StoreService.getMyStore` ya consumía
  `GET /vendedores/me/tienda` (`TiendaResponseDto`), pero ninguna pantalla la
  usaba. El vendedor no tenía un lugar para ver el nombre/descripción de su
  tienda, su empresa, participación o el enlace público.
- **Decisión**:
  - Nueva página **`/vendedor/tienda`** con el ítem "Mi tienda" en el sidebar.
    Usa `VendorStoreStore`, provisto en la ruta lazy junto a `STORE_REPOSITORY`.
  - La ficha muestra nombre, descripción, participación, fecha de creación,
    empresa, id de tienda y accesos a la tienda pública, productos y empresa.
  - Si el backend devuelve `404`, la vista muestra el estado vacío con enlace a
    `/crear-tienda`; los errores se traducen y se pueden reintentar.
  - El adapter de `stores` amplía el modelo `Store` con `companyId`,
    `ownerUserId`, `participationPercentage` y `createdAt` (opcionales) para
    reutilizar el mismo contrato sin duplicar el endpoint.
- **Consecuencias**: el vendedor tiene una vista de identidad de su tienda y un
  atajo a la tienda pública. El endpoint queda consumido por una sola capa
  (`StoreService`). Revertir es retirar la ruta, el ítem del sidebar y los
  campos opcionales del modelo.

## ADR-32: Catálogo maestro de productos

- **Fecha**: 2026-10-21
- **Estado**: Aceptado
- **Contexto**: la app consumía `GET /catalog/productos` solo para enriquecer el
  storefront y no existía una pantalla para administrar el catálogo maestro. El
  contrato expone listado público con filtros/paginación, detalle y CRUD del
  empresario.
- **Decisión**:
  - Nuevo `CatalogProductService`/`CatalogProductsStore` y página
    **`/vendedor/catalogo`** dentro del shell del vendedor.
  - Se consumen `GET /catalog/productos` (q, estado, categoría, paginación),
    `GET /catalog/productos/:id`, `POST /catalog/productos` y
    `PATCH /catalog/productos/:id`.
  - La página muestra SKU, nombre, categoría, precio base, stock y estado; el
    empresario puede crear y editar en un formulario inline. Un vendedor ve el
    listado en modo lectura.
  - El sidebar separa **Catálogo** (productos maestros) de **Ofertas** (lo que
    antes se llamaba "Productos"), para reflejar el contrato.
  - **Limitación conocida del backend**: `GET /catalog/productos` valida
    `pagina`/`limite` como números sin transformar la query string, así que
    rechaza `?pagina=1&limite=20` con `400 VALIDACION`. El servicio omite esos
    parámetros cuando tienen los valores por defecto; la paginación explícita
    queda pendiente de que Core Engine añada la coerción numérica.
- **Consecuencias**: el empresario administra su catálogo y las ofertas siguen
  su flujo propio. La primera página y los filtros `q`/`estado`/`categoria`
  funcionan contra el backend actual; la paginación explícita requiere el fix
  del backend. Revertir es retirar la ruta, el ítem del sidebar y los archivos
  del catálogo.

## ADR-33: Inventario de bodega para administración

- **Fecha**: 2026-10-22
- **Estado**: Aceptado
- **Contexto**: `GET /admin/inventario` expone las líneas de stock de la bodega
  (`LineaInventarioResponseDto`) y exige rol `admin`. El frontend no tenía área
  de administración ni guard para ese rol.
- **Decisión**:
  - Nuevo feature lazy **`admin`** con `ADMIN_ROUTES`, cargado desde
    `app.routes.ts` con `loadChildren`.
  - `adminGuard` en `auth` acepta `admin` y `super_admin`; restaura la sesión con
    refresh, manda al login al anónimo y al inicio a un rol no autorizado.
  - Página **`/admin/inventario`** con resumen (SKU, stock físico, reservado,
    valor total), búsqueda por SKU/nombre, filtro por estado y tabla con stock
    físico/disponible/reservado, precio base y valor total.
  - Adapter tolerante a `snake_case`/`camelCase`, números string y envelopes.
- **Consecuencias**: el área admin queda aislada del panel del vendedor y de su
  guard; añadir futuras pantallas admin solo requiere rutas hijas en
  `ADMIN_ROUTES`. Revertir es retirar el feature, la ruta lazy y el guard.

## ADR-34: Carrito alineado con `CarritoResponseDto`

- **Fecha**: 2026-10-22
- **Estado**: Aceptado
- **Contexto**: el carrito ya consumía los cinco endpoints de `/carrito`, pero
  el adapter descartaba `total`, `expira_en` y los metadatos de cada línea
  (`tienda_id`, `vendedor_id`, `sku`, `estado`). El total se recalculaba en el
  cliente y la reserva temporal del servidor no se mostraba.
- **Decisión**:
  - Introducir `CartSnapshot { items, total, expiresAt }` como valor del puerto
    `CART_REPOSITORY`; todas las mutaciones devuelven el snapshot normalizado.
  - El adapter usa el `total` autoritativo del backend (con fallback derivado) y
    conserva `expira_en`, `tienda_id`, `vendedor_id`, `sku` y `estado`.
  - `CartStore` expone `total` y `expiresAt`; el total del servidor prevalece
    sobre el derivado local y el invitado sigue usando su carrito en
    `localStorage`.
  - La vista del carrito muestra la hora de expiración de la reserva y limita el
    botón de aumentar cantidad al `stock` de la oferta.
- **Consecuencias**: el carrito refleja el estado real del backend (total y
  expiración) y evita añadir más unidades de las disponibles. El flujo de
  invitado no cambia. Revertir es volver a `CartItem[]` y retirar la vista de
  expiración/stock.

## ADR-35: Órdenes del comprador y checkout alineados con `OrderViewResponseDto`

- **Fecha**: 2026-10-22
- **Estado**: Aceptado
- **Contexto**: checkout, historial, detalle y timeline ya consumían `POST
/orders`, `GET /orders`, `GET /orders/:id` y `GET /orders/:id/timeline`, pero
  el adapter descartaba comisión, moneda, comprador/vendedor, dirección y fechas
  del ciclo de vida. La UI mostraba el estado crudo del backend y un
  `orderNumber` inventado cuando el contrato solo expone `id`.
- **Decisión**:
  - El modelo `OrderResponse` incorpora `buyerId`, `sellerId`, `commission`,
    `currency`, `shippingAddress`, `updatedAt` y las fechas `paidAt`,
    `shippedAt`, `deliveredAt`, `cancelledAt`, `returnedAt`.
  - `orderNumber` se deriva del `id` real (`ORD-XXXXXXXX`); se mantiene
    `order_number` como fallback tolerante para respuestas heredadas.
  - Se añade `orderStatusLabel` para traducir `pagada`, `en_preparacion`,
    `enviada`, `entregada`, `cancelada` y `devuelta` en historial, detalle y
    confirmación.
  - El checkout sigue creando la orden con `usar_carrito: true`; el backend
    vacía el carrito y la confirmación usa la orden devuelta.
- **Consecuencias**: el comprador ve estados legibles y la orden conserva el
  contexto completo del contrato. Quedan para siguientes PRs las vistas de
  administración (`/orders/admin/todas`), vendedor (`/orders/vendedor/*`,
  comisiones) y el avance de estado logístico (`PATCH /orders/:id/estado`).
  Revertir es volver al modelo reducido y al estado crudo.

## ADR-36: Órdenes globales y transición de estado para administración

- **Fecha**: 2026-10-22
- **Estado**: Aceptado
- **Contexto**: el área admin ya tenía inventario. Faltaban la vista global de
  órdenes (`GET /orders/admin/todas`) y el avance del ciclo logístico
  (`PATCH /orders/:id/estado`, roles admin/logística).
- **Decisión**:
  - Nueva página **`/admin/pedidos`** con lista global, filtro por estado y
    detalle con timeline.
  - El detalle usa `GET /orders/:id` y `GET /orders/:id/timeline`; el cambio de
    estado usa `PATCH /orders/:id/estado` con los estados permitidos
    (`en_preparacion`, `enviada`, `entregada`, `cancelada`, `devuelta`).
  - Se extiende el puerto de órdenes con `listAll` (admin) y `advanceStatus`
    (logística), reutilizando el adapter y el modelo del checkout.
  - Tras avanzar el estado se actualizan la fila y el detalle sin recargar la
    lista completa.
- **Consecuencias**: el admin opera el ciclo de la orden desde el área de
  administración. Los endpoints de vendedor (`/orders/vendedor/mis-ventas`,
  `/orders/tienda/:id`, comisiones) quedan pendientes porque el backend aún no
  autoriza al rol `empresario` (responde 403). Revertir es retirar la ruta y los
  métodos nuevos del puerto.

## ADR-37: Envíos de logística para administración y empresa

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: el módulo `logistica` era una maqueta visual sin datos reales.
  Core Engine expone `GET /admin/envios` (todas las guías, con `monto`),
  `GET /empresarios/me/envios` (guías de la empresa),
  `POST /empresarios/me/envios/:id/asignacion` (flota `plataforma`/`empresa` en
  modalidad híbrida) y `PATCH /envios/:id/estado` (`enviada`, `entregada`,
  `cancelada`). Las guías nacen del evento `payment.procesado`, no de un alta
  manual.
- **Decisión**:
  - Nueva ruta lazy **`/logistica/envios`** dentro del shell existente, con
    `logisticsGuard` (admin, super_admin y empresario) y `EnviosStore` al
    alcance de la ruta.
  - El store elige el listado según el rol: admin/super_admin usan
    `/admin/envios`; empresario usa `/empresarios/me/envios`. La asignación solo
    se ofrece al empresario para envíos `hibrida`; el avance de estado se ofrece
    al admin y, para el empresario, solo cuando la guía ya está asignada a la
    flota de su tenant.
  - Modelo `Shipment` con guía, pedido, empresa, modalidad, proveedor, estado,
    fecha y `amount` opcional (solo admin). Adapter tolerante a `snake_case`,
    `camelCase`, montos string y envelopes.
  - La tabla filtra por estado en cliente, muestra carga/error/vacío y conserva
    el monto al actualizar una fila con la respuesta sin `monto`.
- **Consecuencias**: la primera fase de logística consume datos reales de
  envíos y cubre el ciclo de despacho. Quedan para siguientes fases el
  field-service (rutas, personal, tracking, incidencias) y la adaptación del
  panel de pedidos del empresario a `GET /orders/empresa`; los endpoints
  `/orders/vendedor/mis-ventas` y `/orders/vendedor/comisiones` siguen
  devolviendo 403 para `empresario` y no se consumen. Revertir es retirar la
  ruta, el ítem del sidebar y las capas nuevas del feature.

## ADR-38: Administración de almacenamiento por empresa

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: Core Engine expone `GET /admin/storage/tenants` con el bucket,
  cuota, uso, objetos y estado de cada organización, además de `PATCH
/admin/storage/tenants/:id` para ajustar cuota/estado y `POST
/admin/storage/tenants/:id/recalcular` para reconstruir el uso desde la
  metadata. El frontend no tenía ninguna pantalla de almacenamiento.
- **Decisión**:
  - Nueva ruta lazy **`/admin/almacenamiento`** dentro del área de
    administración, con `adminGuard` y `StorageStore` al alcance de la ruta.
  - Resumen de empresas, uso total, cuota total y activos; tabla por tenant con
    tenant/bucket, barra de uso, objetos, estado y cuota editable en GB.
  - `PATCH` envía `cuota_bytes` (convertido desde GB) o `estado`; `POST`
    recalcula el uso. Tras cada mutación se actualiza la fila sin recargar.
  - Adapter tolerante a `snake_case`/`camelCase`, números string y
    `PaginaBucketsResponseDto`. Enlaces de navegación desde inventario y pedidos.
- **Consecuencias**: el admin controla cuotas y suspensión por empresa desde la
  consola. Quedan para una siguiente fase el panel de objetos del tenant
  (`/storage/bucket`, `/storage/objetos`, descarga y flujo de subida
  prefirmada). Revertir es retirar la ruta, la página, el store y los enlaces.

## ADR-39: Rutas y paradas de logística de campo

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: `/logistica/rutas` era una página "En construcción". Core Engine
  expone `GET /field/rutas` (rutas del tenant con sus paradas),
  `PATCH /field/rutas/:id` (estado) y
  `PATCH /field/rutas/:id/paradas/:paradaId` (actualizar una parada). El
  `PATCH` de parada exige `nombre` además de `completada`.
- **Decisión**:
  - Sustituir el placeholder por la ruta lazy real, protegida con `fieldGuard`
    (admin, super_admin, empresario, logística, coordinador, supervisor y
    operativo; espeja `ROLES_LOGISTICA`).
  - `RutasStore` carga las rutas con sus paradas, autoselecciona la primera,
    permite filtrar por estado, actualizar el estado de la ruta y
    completar/reabrir paradas.
  - Al cambiar el estado, el backend no devuelve `paradas`; el store conserva
    las existentes al fusionar la respuesta. La actualización de parada envía
    `{ nombre, completada }` para respetar la validación del servicio.
  - Adapter tolerante a `snake_case`/`camelCase`, envelopes y paradas sin
    orden explícito.
- **Consecuencias**: primera fase de field-service cubierta con rutas y paradas.
  Quedan personal, incidencias, tracking, asistencia y asignación de flota.
  Revertir es restaurar el placeholder y retirar el store, la página y el puerto.

## ADR-40: Personal de logística de campo

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: `/logistica/repartidores` era una página "En construcción". Core
  Engine expone `GET /field/personal` con el equipo del tenant, su cargo,
  disponibilidad, contacto, ruta/vehículo asignado, check-in y última ubicación.
- **Decisión**:
  - Sustituir el placeholder por una vista real protegida con `fieldGuard`.
  - `PersonalStore` carga el equipo, autoselecciona el primero, permite buscar
    por nombre/correo/teléfono y filtrar por estado; resume equipo, en ruta,
    disponibles y fuera de turno.
  - Vista maestro-detalle con ficha de contacto, ruta/vehículo, check-in y
    coordenadas reportadas. Sin mutaciones en esta fase.
  - Adapter tolerante a `snake_case`/`camelCase`, números string y envelopes.
- **Consecuencias**: el empresario consulta su equipo de reparto desde la
  consola. Quedan incidencias, tracking, asistencia y asignación de flota.
  Revertir es restaurar el placeholder y retirar store, página y puerto.

## ADR-41: Incidencias de logística de campo

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: `/logistica/incidencias` era una página "En construcción". Core
  Engine expone `GET /field/incidencias` (filtros opcionales `estado` y
  `rutaId`), `GET /field/incidencias/:id` y
  `PATCH /field/incidencias/:id` con `estado` y/o `resolucion`.
- **Decisión**:
  - Sustituir el placeholder por una vista real protegida con `fieldGuard`.
  - `IncidenciasStore` carga y autoselecciona la primera incidencia, filtra por
    estado y resume abiertas, en progreso y resueltas.
  - Ficha de detalle con descripción, personal/vehículo/ruta vinculados y
    edición inline de estado y resolución. El `PATCH` solo envía los campos
    modificados.
  - Adapter tolerante a `snake_case`/`camelCase`, `created_at`/`updated_at` y
    envelopes.
- **Consecuencias**: la consola permite cerrar el ciclo de una incidencia sin
  salir de logística. Quedan tracking, asistencia, visitas y asignación de
  flota. Revertir es restaurar el placeholder y retirar store/página/puerto.

## ADR-42: Almacenamiento del tenant

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: la consola de administración ya gestionaba cuotas por empresa,
  pero el tenant no tenía acceso a su propio bucket ni a sus objetos. Core
  Engine expone `GET /storage/bucket`, `GET /storage/objetos`,
  `POST /storage/subidas` (URL prefirmada), `POST
/storage/objetos/:id/confirmar`, `GET /storage/objetos/:id/descarga` y
  `DELETE /storage/objetos/:id`.
- **Decisión**:
  - Nuevo feature lazy **`storage`** montado en el shell del vendedor en
    **`/vendedor/almacenamiento`**; el `vendorGuard` existente protege la ruta.
  - Resumen de uso, disponible, cuota y objetos; barra de consumo y bucket.
  - Subida en tres pasos: solicitud prefirmada, `PUT` directo con `fetch` (sin
    interceptor de auth) y confirmación; después se refrescan bucket y objetos.
  - Búsqueda/filtro por estado, descarga con URL prefirmada y borrado con
    confirmación inline (sin diálogos nativos).
  - Adapter tolerante a `snake_case`/`camelCase`, números string y envelopes.
- **Consecuencias**: el tenant gestiona sus archivos desde el panel. La subida
  directa depende de CORS de MinIO en el entorno. El inicial queda en 515.26 kB;
  se ajusta el techo de aviso de 515 a 516 kB (error 560 kB) para absorber este
  feature sin recortar otros módulos. Queda para una siguiente fase la edición
  de metadatos/etiquetas y la integración con imágenes de catálogo. Revertir es
  retirar `STORAGE_ROUTES`, el ítem del sidebar y el feature.

## ADR-43: Workspaces separados por contexto y rol

- **Fecha**: 2026-10-22
- **Estado**: Aceptado
- **Contexto**: el panel del vendedor contenía la gestión de empresa y el
  header público exponía Vendedor, Facturación y Logística a cualquier persona.
  Esto mezclaba la operación de una tienda con la administración del tenant y
  obligaba a que cada módulo interno conviviera con el chrome del storefront.
- **Decisión**:
  - El workspace de empresa vive en `/empresa/**`, protegido por
    `companyGuard` para el rol `empresario`, con sidebar propio para operación,
    tiendas, vendedores y logística.
  - El panel `/vendedor/**` conserva únicamente la operación de tienda; la
    entrada histórica `/vendedor/empresa` redirige a `/empresa` para no romper
    enlaces existentes.
  - El header y footer públicos no muestran módulos internos; los workspaces
    tienen su propio shell y no cargan carrito, wishlist ni soporte flotante.
  - `isCompanyOwnerRole` e `isStoreSellerRole` expresan la diferencia entre
    propietario y vendedor sin romper `isSellerRole`, que sigue describiendo
    cualquier rol de negocio.
- **Consecuencias**: la jerarquía visual y de permisos coincide con el modelo
  empresarial. La siguiente etapa añadirá slugs legibles para empresas/tiendas
  y resolverá la identidad por slug contra el backend; los UUID siguen siendo
  claves internas. Revertir es volver a anidar `COMPANY_ROUTES` en `vendor` y
  restaurar el chrome global en todas las rutas.

## ADR-44: Autorización por workspace, scope y propiedad logística

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: la primera separación visual distinguía empresa y vendedor,
  pero logística seguía expuesta como una ruta global y el frontend no modelaba
  `store_id`, permisos delegados ni el propietario de una flota. Eso permitía
  confundir administración de plataforma, tenant, tienda y reparto.
- **Decisión**:
  - `super_admin`/`admin` quedan en plataforma: pueden administrar
    infraestructura y auditoría, pero no poseen ni operan logística global.
  - `empresario` administra su tenant, varias tiendas, vendedores, catálogo de
    empresa y flota `company`; `vendedor` administra una sola tienda, permisos
    de tienda, productos propios/ofertas de empresa y flota `store`.
  - Se centraliza la matriz en `authorization.model.ts` y se agregan
    `workspaceGuard`/`logisticsGuard` para evitar navegación fuera de scope.
  - `/empresa/logistica` y `/vendedor/logistica` cargan el mismo módulo con
    contexto comercial; `/logistica` representa un tenant logístico
    independiente creado por un empresario o vendedor.
  - Los contratos de sesión transportan `tenantId`, `storeId`,
    `logisticsCompanyId`, rol logístico, permisos y `logisticsOwnership`. La
    autoridad final será RLS en API/DB, con políticas por tenant, tienda,
    empresa logística, propietario de producto y propietario de flota.
- **Consecuencias**: el vendedor puede delegar permisos sin elevarse a empresa
  o plataforma y el empresario puede invitar vendedores para asignarlos a una
  única tienda mediante el contrato de invitaciones de ADR-46. La
  especificación completa de RLS, políticas negativas y pendientes backend
  vive en `docs/workspaces-y-rls.md`.

## ADR-45: Ventas y tiendas consolidadas del empresario

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: el workspace `/empresa/*` ya separaba el contexto de empresa,
  pero Ventas y Tiendas seguían como "En construcción". Core Engine expone
  `GET /orders/empresa` (filtros `tiendaId`, `estado`, `limite`),
  `GET /empresarios/me/ventas` (estado de cuenta de comisiones) y
  `GET /empresarios/me/tiendas`.
- **Decisión**:
  - `/empresa/ventas` consume las órdenes consolidadas y el estado de cuenta:
    total vendido, comisión, neto empresa y comisiones pendientes.
  - Filtros por tienda y estado que vuelven a consultar `/orders/empresa`; el
    detalle de la orden reutiliza el modelo del checkout (`OrderResponse`).
  - `/empresa/tiendas` lista las sucursales de `/empresarios/me/tiendas`, su
    participación y un enlace al storefront público.
  - Un único `CompanyPortalStore`/puerto cubre órdenes, ventas y tiendas. Los
    adapters toleran `snake_case`/`camelCase`, montos string y envelopes.
  - El panel del vendedor (`/vendedor/pedidos`) no se toca: sigue siendo el POS
    de tienda; el consolidado de empresa vive en `/empresa/ventas`.
- **Consecuencias**: el empresario ya tiene la vista consolidada sin mezclar
  roles de tienda y empresa. El workspace base deja el inicial en 534.57 kB;
  este PR ajusta el techo de aviso a 540 kB (error 560 kB) para que el gate de
  presupuesto siga siendo útil sin bloquear el feature. Quedan clientes,
  compras, gastos y reportes del workspace. Revertir es restaurar los
  placeholders y retirar store/páginas.

## ADR-46: Invitaciones de vendedores con tienda única

- **Fecha**: 2026-10-23
- **Estado**: Aceptado
- **Contexto**: Core Engine incorporó invitaciones de vendedores mediante
  `POST /empresas/:empresaId/invitaciones/vendedores`, consulta y aceptación
  pública por token, listado empresarial y revocación. La alta directa con
  contraseña queda como endpoint legado.
- **Decisión**:
  - La raíz `/` presenta **Crear empresa** y usa `/crear-empresa`; la ruta
    histórica `/crear-tienda` redirige para conservar enlaces existentes.
  - `/empresa/vendedores` consume las tiendas disponibles, permite al
    empresario generar invitaciones y muestra la URL copiable, vendedores
    activos e invitaciones pendientes. El correo se captura como parte local +
    dominio (Gmail por defecto) para que el empresario solo escriba lo esencial.
  - La ruta corta `/i/<token>` es la forma nueva de compartir; la histórica
    `/registro/vendedor?token=...` se mantiene para no romper enlaces ya
    enviados. Ambas consultan la invitación pública y envían solo `nombre` y
    `contrasena` a la aceptación. La sesión devuelta por el backend se instala
    en `AuthStore` y lleva al nuevo vendedor a su workspace.
  - La aceptación muestra el correo como verificado y de solo lectura: la
    invitación está atada a ese correo y el backend no acepta cambiarlo.
  - El panel genera un mensaje de WhatsApp con empresa, tienda, participación,
    vencimiento y enlace, además de una tarjeta de vista previa.
  - Una empresa puede tener múltiples vendedores y tiendas; cada vendedor se
    asigna a una única tienda disponible. La autorización del empresario, la
    expiración de 72 horas, el uso único y la asignación final siguen siendo
    responsabilidad del backend.
- **Consecuencias**: el frontend ya no solicita ni transmite contraseñas desde
  el panel empresarial y no usa el endpoint legado para nuevas altas. Las
  invitaciones pendientes pueden revocarse desde el workspace. Las rutas de
  invitación cargan sus providers mediante entradas lazy para no aumentar el
  bundle inicial. Revertir es restaurar el formulario directo y retirar las
  rutas/puertos de invitación.

## ADR-47: Raíz pública con entrada contextual para empresarios

- **Fecha**: 2026-10-24
- **Estado**: Aceptado
- **Contexto**: después de completar el alta de empresa, un empresario podía
  volver a la raíz pública y seguir viendo la invitación para crear otra
  empresa. La raíz también debía continuar disponible para buscar tiendas y
  crear una empresa logística.
- **Decisión**:
  - `/` permanece pública y siempre conserva las entradas de buscar tienda y
    crear empresa logística.
  - Cuando `AuthStore` tiene un usuario con rol `empresario` y `tenantId`, la
    raíz reemplaza únicamente la tarjeta de creación de empresa por un acceso
    al workspace `/empresa/inicio`.
  - Los derivados `isCompanyOwner` y `hasActiveCompany` viven en
    `AuthStore.withComputed`; las páginas solo consumen esas señales.
  - `/crear-empresa` mantiene un guard que evita repetir el onboarding de una
    empresa ya activa, sin bloquear la navegación pública de `/`.
- **Consecuencias**: el empresario conserva una entrada pública útil y recibe
  una ruta contextual hacia su workspace; el vendedor y el visitante anónimo
  mantienen el flujo de búsqueda y registro existente. El backend sigue siendo
  la autoridad de tenant y permisos.

## ADR-48: Productos iniciales creados durante el onboarding empresarial

- **Fecha**: 2026-10-24
- **Estado**: Aceptado
- **Contexto**: el paso de productos solo permitía seleccionar productos ya
  existentes en `GET /catalog/productos`. Cuando el catálogo global estaba
  vacío, el empresario no tenía nada que seleccionar y el botón de publicar
  permanecía inactivo.
- **Decisión**:
  - El empresario puede crear cinco productos maestros dentro del paso 3 con
    SKU, nombre, descripción, categoría, precio base y stock.
  - El frontend usa `POST /catalog/productos` para crear cada producto y luego
    `POST /vendedores/productos` para publicar cada oferta en la tienda recién
    creada.
  - El proceso es atómico desde la experiencia del asistente: solo avanza a
    "Listo" cuando los productos y sus ofertas se completan; si falla una
    operación se conserva el paso y se muestra el error para reintentar.
  - Las imágenes no forman parte de este flujo porque el contrato actual de
    Core Engine no expone un campo ni un endpoint de carga de imágenes.
- **Consecuencias**: un catálogo global vacío ya no bloquea el alta de una
  empresa. Los productos creados pertenecen al catálogo de la empresa y se
  publican en su tienda; la carga de imágenes queda pendiente de un contrato
  backend específico.

## ADR-49: Origen público para invitaciones de vendedores en producción

- **Fecha**: 2026-10-24
- **Estado**: Aceptado
- **Contexto**: Core Engine puede generar la URL de una invitación usando su
  `FRONTEND_URL`. Si esa variable no está configurada en producción, devuelve
  el fallback local `http://localhost:5173`, que no es utilizable por el
  vendedor invitado.
- **Decisión**:
  - Producción debe configurar Core Engine con
    `FRONTEND_URL=https://kb-coleccion-internacional-ni.web.app` para que el
    backend genere el enlace correcto desde el origen.
  - Como protección adicional, el frontend reemplaza orígenes loopback
    (`localhost`, `127.0.0.1` o `::1`) por `environment.frontendUrl` en
    **cualquier entorno**, no solo en producción. Así `ng serve` también
    comparte enlaces utilizables.
  - Al adaptar la URL, el enlace histórico
    `/registro/vendedor?token=...` se convierte en la ruta corta `/i/<token>`;
    si ya viene corto, se conserva.
  - Los enlaces públicos válidos permanecen intactos.
- **Consecuencias**: el panel empresarial deja de mostrar enlaces locales en
  producción y en desarrollo, sin ocultar configuraciones incorrectas del
  backend ni alterar URLs públicas legítimas. La variable de entorno del backend
  sigue siendo obligatoria para evitar que otros consumidores reciban el
  fallback local.

## ADR-50: API pública a través del proxy del gateway

- **Fecha**: 2026-10-25
- **Estado**: Aceptado
- **Contexto**: el frontend de Firebase es público y el gateway de staging exige
  `EDGE_BASIC_AUTH` para las rutas directas. Enviar esa credencial desde Angular
  obligaría a publicarla en `environment`, `config.json` o el bundle, lo que
  contradice `R-SE-2`/`R-CD-2`. Core Engine expone un proxy público
  `/api-proxy/api/v1/**` que añade el Basic en el servidor y reenvía al gateway
  interno.
- **Decisión**:
  - `environment.prod.ts` y `public/config.json` apuntan a
    `https://api.kbcoleccion.com/api-proxy/api/v1`.
  - El navegador no recibe ni envía el Basic; el proxy lo inyecta server-side.
  - Las rutas con sesión siguen usando `Bearer`; el gateway valida el JWT y RLS.
  - El proxy es público y **no** es una frontera de seguridad: la autorización
    real es el JWT. Debe estar en `CORS_ORIGINS` el origen de Firebase.
  - El rollback consiste en volver a `https://api.kbcoleccion.com/api/v1` y
    desplegar, solo si el cliente deja de necesitar el proxy.
- **Consecuencias**: se elimina el secreto del frontend y se mantiene el gate de
  staging para el resto de clientes. El detalle operativo vive en
  [`api-proxy.md`](./api-proxy.md).

## ADR-51: Clientes del panel empresario derivados de pedidos + registro local

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: el panel empresarial necesita una vista de clientes con KPIs,
  segmentos, búsqueda e importación. Core Engine no expone un endpoint de
  clientes por empresa y `GET /orders/empresa` devuelve `comprador_id` y totales,
  pero no el nombre, teléfono o correo del comprador.
- **Decisión**:
  - La cartera se deriva de `GET /orders/empresa`, agrupando por `comprador_id`
    y calculando compras, gasto, primera y última compra.
  - El contrato actual de `GET /orders/empresa` no expone nombre, teléfono ni
    correo del comprador, así que los clientes derivados usan un nombre de
    respaldo (`Cliente <id>`) y `—` en los datos ausentes. Los clientes
    manuales/importados sí conservan el contacto que registra el empresario.
  - Los pedidos cancelados o devueltos no cuentan para las métricas del cliente.
  - Los clientes creados o importados manualmente se guardan en
    `localStorage` bajo `ecom_company_clients_<tenant>`, aislados por tenant, y
    se fusionan con la cartera derivada cuando comparten `buyerId`.
  - La importación acepta CSV compatible con Excel (`,`, `;` o tabulador) con
    encabezados en español o inglés; `.xlsx` no está soportado todavía.
  - Las pestañas y filtros (frecuentes, activos, inactivos) se calculan en el
    adaptador puro a partir de las constantes del feature.
- **Consecuencias**: el módulo funciona sin cambios de backend y mantiene los
  datos manuales en el navegador del empresario. Cuando exista un endpoint de
  clientes, el registro local podrá migrarse y el adaptador de pedidos quedará
  como respaldo. La importación `.xlsx` y la sincronización de contactos
  requieren contrato backend o una librería adicional.

## ADR-52: Productos y servicios en el workspace de empresa

- **Fecha**: 2026-10-27
- **Estado**: Sustituido parcialmente por ADR-74 (persistencia server-side)
- **Contexto**: el sidebar del workspace de empresa ofrecía "Productos /
  Servicios" (`/empresa/productos`), pero la página solo embebía el catálogo
  maestro de productos. No existía forma de registrar servicios ni de
  distinguirlos de los productos; Core Engine tampoco expone un endpoint de
  servicios.
- **Decisión**:
  - La página pasa a tener dos pestañas: **Productos**, que reutiliza
    `CatalogComponent` en modo embebido (`embedded`), y **Servicios**, con su
    propio formulario, tabla, búsqueda, filtros y paginación.
  - Un servicio se identifica por un código inmutable, nombre, descripción,
    categoría, precio, duración en minutos y estado (`activo`/`inactivo`). El
    código se normaliza a mayúsculas y es único por empresa.
  - Mientras Core Engine no exponga el contrato de servicios, se persisten en
    `localStorage` bajo `ecom_company_services_<tenant>`, aislados por empresa y
    saneados al leerlos (`R-RB-4`). La lógica vive en
    `CompanyServicesStore` y en el adapter puro del feature.
  - Los productos siguen consumiendo `GET/POST/PATCH /catalog/productos`; no se
    inventa un `DELETE` de productos porque el contrato no lo documenta.
  - `CatalogComponent` acepta `embedded` para ocultar la miga de pan, usar `h2`
    y delegar el SEO a la página contenedora.
- **Consecuencias**: el empresario administra productos y servicios desde un
  único apartado sin cambios de backend. Los servicios quedan ligados al
  navegador del empresario hasta que exista endpoint; migrarlos será sustituir
  el almacenamiento local por un repositorio HTTP manteniendo el store y la UI.
  Revertir es eliminar la pestaña, el store, el adapter y el ítem de pruebas.

## ADR-53: Vista previa de invitaciones con HTML estático

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: WhatsApp y otros crawlers no ejecutan JavaScript. Firebase
  Hosting sirve la SPA con un único `index.html` para todas las rutas, así que
  una invitación compartida mostraba el host y la URL cruda, sin imagen ni
  título útil. El plan Spark no permite Cloud Functions ni SSR para generar
  metadatos por token.
- **Decisión**:
  - El `postbuild` genera `invitacion.html` copiando el shell compilado y
    reemplazando solo título, Open Graph, Twitter y `robots` (`noindex`).
  - `firebase.json` sirve `/i/**` y `/registro/vendedor` desde ese archivo; el
    resto de rutas sigue con `index.html`.
  - `public/og-invitacion.png` (1200 × 630) se genera desde
    `docs/assets/og-invitacion.html` con `npm run og-image`.
  - La tarjeta es genérica (“Tu tienda te espera”); la personalización de
    empresa, tienda y participación viaja en el mensaje de WhatsApp.
- **Consecuencias**: se obtiene una vista previa atractiva sin SSR ni plan Blaze.
  Una tarjeta distinta por empresa requeriría SSR, Cloud Functions o un Worker
  externo. Hay que mantener sincronizado el dominio público en `index.html` y
  en `scripts/commands/generate-invitation-html.mjs`.

## ADR-54: Centro de ventas con POS local en el workspace de empresa

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: `/empresa/ventas` solo permitía consultar las órdenes
  consolidadas y el estado de cuenta. El empresario necesitaba registrar ventas
  desde el panel con un asistente guiado y una venta rápida tipo POS. Core
  Engine no expone un POST de ventas de empresa: solo `GET /orders/empresa`,
  `GET /empresarios/me/ventas`, el catálogo de productos y los servicios
  locales del feature.
- **Decisión**:
  - La página se rediseña como centro operativo: KPIs de ventas del día/mes,
    cantidad, ticket promedio y ganancia estimada; clientes recurrentes;
    historial por periodo, forma de pago, búsqueda y paginación.
  - `CompanySalesStore` combina las órdenes reales con las ventas locales.
    Las ventas nuevas se persisten por tenant en
    `localStorage` bajo `ecom_company_sales_<tenant>` y se sanean al leerlas.
  - **Nueva Venta** es un asistente de seis pasos: cliente (existente,
    consumidor final o rápido), productos del catálogo, servicios locales,
    resumen con descuento, pago/fecha y observaciones.
  - **Venta rápida** permite escanear o escribir un SKU/nombre, acumular líneas,
    elegir fecha y forma de pago, y cobrar en un solo paso.
  - Formas de pago: efectivo, tarjeta, transferencia, PayPal, otro y pago
    separado. El pago separado se registra como pendiente.
  - La ganancia local queda en cero porque el contrato no expone costo; en las
    órdenes del backend se usa `monto_empresario` del estado de cuenta.
  - La ruta hija se carga de forma lazy para no aumentar el bundle inicial.
- **Consecuencias**: el empresario puede operar ventas sin cambios de backend y
  el historial combina datos reales con registros locales. Migrar a un endpoint
  futuro implica sustituir la persistencia local por un repositorio HTTP
  manteniendo el store y la UI. Los recurrentes se derivan de los clientes
  frecuentes hasta que exista una marca explícita de recurrencia.

## ADR-55: Catálogo administrable con metadatos locales y modal unificado

- **Fecha**: 2026-10-27
- **Estado**: Sustituido parcialmente por ADR-74 (persistencia server-side)
- **Contexto**: el empresario necesita administrar el catálogo como un
  inventario real (KPIs, stock mínimo/máximo, costo, margen, marca, código de
  barras, garantía, materia prima, ubicación y estado) y dar de alta productos
  y servicios desde un modal. `GET/POST/PATCH /catalog/productos` solo expone
  SKU, nombre, descripción, categoría, precio base, stock y estado; Core Engine
  no tiene endpoint de servicios ni de estos campos extendidos.
- **Decisión**:
  - `CompanyProductsStore` carga **todas** las páginas de
    `GET /catalog/productos` (límite máximo 100 por página) y las combina con
    `CompanyProductMetadata`, persistidos por tenant en
    `ecom_company_product_meta_<tenant>`. Los derivados (filas, filtros, orden,
    paginación y KPIs) viven en `withComputed` (`R-ST-2`, `R-ST-3`).
  - Los campos que el API no soporta se guardan localmente: costo, marca,
    código de barras, unidad, fracciones, unidad de compra, contenido,
    tipo de precio/costo, stock mínimo/máximo, garantía, materia prima,
    ubicación y estado visible. El SKU, nombre, descripción, categoría, precio
    base y stock siguen siendo la fuente de verdad del API.
  - `CompanyProductModalComponent` es presentacional y emite
    `CompanyCatalogFormValue`; la página decide si crea/edita un producto
    (`CompanyProductsStore`) o un servicio (`CompanyServicesStore`, local).
  - Los servicios incorporan costo, marca, código de barras y unidad, y
    comparten la tabla y el modal con los productos.
  - La página ofrece KPIs, pestañas Productos/Servicios/Materia Prima, filtros,
    orden, paginación, exportación CSV y plantilla descargable. La importación
    de Excel queda como aviso explícito de próxima fase.
  - El presupuesto de advertencia del bundle inicial sube de 545 kB a 550 kB
    por los estilos de la nueva UI; el límite de error permanece en 560 kB.
- **Consecuencias**: el módulo se aproxima al diseño de inventario solicitado
  sin inventar contratos de backend. Los metadatos y los servicios quedan
  ligados al navegador del empresario; cuando existan endpoints, se sustituye
  el almacenamiento local por repositorios HTTP manteniendo stores y UI.
  Revertir es retirar el store de metadatos, el modal y los campos extendidos,
  y volver a la tabla simple de ADR-52.

## ADR-56: Módulo de clientes compartido entre empresa y vendedor

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: existían dos implementaciones de Clientes: el CRM de empresa
  (`features/applications/company/pages/company-clients`, derivado de `/orders/empresa` y
  con registro local por tenant) y la lista del vendedor
  (`features/applications/store/pages/clients`, contra el contrato asumido
  `/vendedores/clientes`, que Core Engine no implementa). Duplicaban modelo,
  store, modal y tabla, y el vendedor no tenía KPIs ni segmentos.
- **Decisión**:
  - Se crea el feature compartido `features/domains/clients` con modelo, adaptador,
    store, página y modal únicos.
  - El puerto `CLIENTS_DATA_SOURCE` entrega las órdenes del ámbito activo y la
    clave de storage. Empresa usa `GET /orders/empresa` y
    `ecom_company_clients_<tenant>`; vendedor usa
    `GET /orders/vendedor/mis-ventas` y `ecom_vendor_clients_<usuario>`.
  - `CLIENTS_PAGE_CONFIG` define título, subtítulo, miga de pan e importación.
    La página no conoce rutas ni roles hardcodeados.
  - `ClientsHttpDataSource` implementa el puerto para ambos ámbitos: el workspace
    configura `CLIENTS_SCOPE_CONFIG` (ámbito y sufijo de órdenes) y los tokens
    ligeros viven en `shared/clients/` para no arrastrar el adaptador al bundle
    inicial.
  - Los derivados (KPIs, tabs, chips, búsqueda, paginación y recurrentes) viven
    en `ClientsStore.withComputed`; el estado de cada workspace determina los
    datos visibles.
  - El buscador del POS (`ClientSearchStore`) se mantiene independiente porque
    resuelve la selección rápida de clientes en una venta, no la cartera CRM.
- **Consecuencias**: el vendedor obtiene la misma experiencia de clientes,
  acotada a sus ventas, sin duplicar lógica. El storage histórico de empresa se
  conserva. Un endpoint futuro de clientes se integra sustituyendo la fuente de
  datos, sin tocar la página ni el store.

## ADR-57: Primitivos compartidos de pedidos entre ventas y POS

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: Ventas de empresa (`company-sales`) y Pedidos/POS del vendedor
  duplicaban etiquetas, colores y transiciones de estado, el badge de estado y
  el bloque de totales. Además, cada flujo tenía su propia interpretación de
  estados (`creada/pagada/enviada/...` en empresa y
  `pendiente/en_proceso/completado/cancelado` en vendedor).
- **Decisión**:
  - Se crea `shared/orders` con `ORDER_STATUS_META`, que normaliza ambos
    vocabularios y expone etiqueta y tono por estado.
  - `OrderStatusBadgeComponent` es único para empresa y vendedor.
  - `OrderTotalsComponent` recibe subtotal, descuento, IVA opcional y total.
    El descuento puede ser editable (POS) o solo informativo (resumen/venta
    rápida), y el IVA se oculta cuando el flujo no lo aplica.
  - La tabla de Ventas de empresa, el detalle/listado del vendedor y el panel
    del POS consumen estos componentes; el estilo y la accesibilidad quedan en
    un solo lugar.
- **Consecuencias**: se elimina la duplicación visual y de metadatos de estado,
  sin forzar una misma pantalla para dos flujos distintos. La unificación del
  modelo de orden, adaptador, store y tabla queda como siguiente fase; los
  stores conservan sus capacidades específicas (ventas locales de empresa,
  polling y transiciones del POS).

## ADR-58: Registro de módulos por workspace y permisos

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: los sidebars de empresa y vendedor declaraban sus ítems en
  arrays hardcodeados, con rutas y permisos repartidos. La visibilidad dependía
  de comprobaciones por rol y no había una fuente única para decidir qué módulo
  ve cada sesión. Además, los módulos financieros y de administración debían
  quedar reservados al propietario o a permisos delegados.
- **Decisión**:
  - Se crea `core/workspace` con el registro `CAPABILITY_MODULES`: id, etiqueta,
    icono, ruta, sección, workspace, permiso y estado (`ready`/`soon`).
  - Los shells construyen los grupos desde `AuthStore` y
    `capabilityModuleGroups(...)`, que filtra por `canEnterWorkspace` y
    `hasPermission`. Los sidebars son presentacionales y reciben los grupos.
  - `moduleGuard(id)` protege las rutas con el mismo registro; el registro se
    importa de forma lazy para no aumentar el bundle inicial.
  - Se amplían los permisos `company:*` para ventas, clientes, catálogo,
    compras, gastos, caja, cuentas por pagar, salarios, proformas, códigos de
    barras, créditos, impuestos, reportes, estadísticas, notificaciones y
    configuración. El vendedor conserva permisos `store:*` y no recibe los
    módulos de empresa.
  - La UI oculta lo no permitido, pero la autorización real sigue en el backend
    y RLS; el guard solo evita navegación incoherente.
- **Consecuencias**: añadir un módulo es una entrada de registro + permiso +
  guard, sin duplicar menús. Los módulos “soon” ya aparecen según sesión y se
  implementan después. La separación por carpetas `features/modules` se podrá
  hacer más adelante para la composición de módulos, sin mover el dominio.

## ADR-59: Capa de composición `features/modules` y dominios `domainOnly`

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: `features/domains/clients` mezclaba dominio reutilizable (modelo,
  adaptador, store, fuente HTTP) con la composición de workspace (página,
  modal y rutas). Al aparecer más módulos, esa mezcla impide reutilizar el
  dominio sin arrastrar UI y obliga a que todo feature tenga rutas, incluso los
  que solo exponen lógica.
- **Decisión**:
  - `features/<dominio>/` puede declarar `domainOnly: true`: conserva modelos,
    adapters, constants, repositories, services y state, sin páginas ni rutas.
  - `features/modules/<módulo>/` es la capa de composición: páginas, componentes
    y `<módulo>.routes.ts`. Consume dominios por su `public-api.ts`.
  - `R-AR-16` descubre módulos anidados bajo `features/modules` y omite la
    exigencia de rutas para features `domainOnly`.
  - Piloto: `features/modules/shared/clients` contiene la página, el modal y las rutas;
    `features/domains/clients` queda como dominio. Empresa y vendedor apuntan sus rutas
    al módulo y siguen inyectando `CLIENTS_PAGE_CONFIG`/`CLIENTS_SCOPE_CONFIG`.
  - `cart` no es un módulo de workspace y permanece fuera.
- **Consecuencias**: el dominio de clientes se puede consumir desde otros
  módulos sin cargar la página. Los próximos módulos (Ventas, Productos,
  Compras, etc.) podrán seguir el mismo patrón. El motor de reglas gana el
  concepto de feature de dominio y módulo anidado; añadir un módulo exige
  declarar su contrato, sus páginas y sus rutas, sin duplicar dominio.

## ADR-60: Dominio y adaptador compartidos de pedidos

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: empresa y vendedor normalizaban pedidos por caminos distintos
  (`cart/adapters/order` y `vendor/adapters/vendor`). Ambos toleraban
  `snake_case`/`camelCase`, envelopes, centavos y líneas con nombres distintos,
  pero con reglas duplicadas y divergentes.
- **Decisión**:
  - Se crea `features/domains/orders` como dominio `domainOnly` con `Order` y
    `OrderLine`.
  - `adaptOrder(s)FromBackend` acepta los contratos de empresa (`OrderView`,
    `oferta_id`, `precio_unitario_cents`, `comprador_id`) y de vendedor
    (`producto_id`, `precio`, `cliente` anidado, `cliente_id`), además de
    envelopes, total/total_cents y líneas inválidas.
  - El adaptador de empresa conserva `OrderResponse` para no romper sus stores;
    el de vendedor conserva `VendorOrder` y normaliza su estado. Las páginas,
    stores y tablas actuales no cambian en esta fase.
  - El estado compartido se queda como texto; la presentación usa
    `shared/orders` (ADR-57) para etiqueta, tono, badge y totales.
- **Consecuencias**: una sola normalización de pedidos para ambos workspaces.
  El adaptador compartido entra en el bundle inicial porque los servicios de
  empresa/vendedor se importan eager; el aviso de presupuesto sube de 550 a
  555 kB (el error permanece en 560 kB, R-PF-1). La siguiente fase puede
  extraer el store/tabla compartidos y mover la composición de Ventas/Pedidos a
  `features/modules/shared/sales` sin volver a tocar el contrato de entrada.

## ADR-61: Tabla de pedidos compartida

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: Ventas de empresa y Pedidos recientes del vendedor mantenían
  dos tablas HTML con columnas, formato de fecha, enlace y badge duplicados.
  Ya compartían modelo/adaptador (ADR-60) y presentación de estado/totales
  (ADR-57).
- **Decisión**:
  - Se crea `shared/orders/components/order-table` con contrato
    `OrderTableRow`/`OrderTableColumn` en
    `shared/orders/models/order-table.model.ts`.
  - La tabla es presentacional: recibe `rows`, `columns`, `dateFormat` y los
    `data-testid` de fila/tabla. No inyecta stores ni conoce rutas de negocio;
    el enlace opcional del número llega como `numberHref`.
  - Ventas de empresa declara sus nueve columnas (venta, fecha, cliente,
    método, productos, proveedor, total, ganancia, estado) y conserva
    `company-sales-row`/`company-sales-table`.
  - Pedidos recientes del vendedor usa las columnas pedido, cliente, total,
    estado y fecha, con `dateFormat="datetime"`, enlace a
    `/vendedor/pedidos/:id` y `recent-order-row`.
  - Las claves de columna se limitan a las que ambos flujos necesitan; una
    columna nueva se añade al modelo y a la plantilla compartida.
- **Consecuencias**: una sola tabla para ambos workspaces, con la composición
  de cada pantalla en su componente. El store compartido sigue pendiente;
  cuando llegue, la tabla no necesitará cambios porque solo consume filas ya
  normalizadas.

## ADR-62: Store compartido de pedidos

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: los stores de pedidos del vendedor y de ventas de empresa
  repetían el ciclo de carga (spinner, error, marca de actualización), la
  recarga silenciosa, el detalle y el cambio de estado con avisos. El dominio y
  el adaptador ya eran comunes (ADR-60), pero cada store seguía gestionando su
  propia lista.
- **Decisión**:
  - Se añade `shared/orders/state/with-orders` como feature de
    `@ngrx/signals`: `withOrders<T, S>(token)` aporta `orderRecords`, `loading`,
    `error`, `lastUpdatedAt`, `selectedRecord` y los indicadores de detalle.
  - El puerto `OrdersDataSource<T, S>` vive en `shared/orders/repositories` y
    solo exige `list`; `detail` y `updateStatus` son capacidades opcionales.
    Cada workspace crea su token con `createOrdersDataSourceToken`.
  - `VendorOrderRepository` se adapta con `createVendorOrdersSource`; el
    `VendorOrdersStore` conserva su tipo `VendorOrder`, su API pública
    (`orders`, `selectedOrder`, filtros, KPIs y sondeo) y solo delega la
    carga/detalle/estado en la feature.
  - El tipo y el estado del pedido son parámetros del workspace. Empresa la
    reutiliza con `OrderResponse` y su propio token; como su pantalla es de
    solo lectura, su fuente implementa únicamente `list`.
  - `OrdersFeatureOptions` permite adaptar los mensajes al vocabulario de cada
    panel; empresa conserva "No se pudieron cargar las ventas.".
  - Los ids del contrato de empresa son `string | number`; el store los
    normaliza con `String` al llamar al detalle o al cambio de estado.
  - El estado compartido se queda en `shared/orders`, no en `features/domains/orders`:
    el dominio sigue siendo `domainOnly` y las piezas de estado no entran en el
    grafo eager que consumen los adaptadores de empresa (el store solo aparece
    en el chunk lazy del vendedor).
- **Consecuencias**: una sola semántica de carga, detalle y cambio de estado
  para vendedor y empresa. El bundle inicial pasa de 551.98 a 552.08 kB en la
  primera migración y a 552.27 kB al migrar empresa (techo de aviso 555 kB);
  la feature del store permanece lazy. Queda mover la composición de
  Ventas/Pedidos a `features/modules/shared/sales`.

## ADR-63: Módulo de composición de Ventas

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: la página y los modales de Ventas de empresa vivían dentro de
  `features/applications/company` junto al dominio y al store. `empresas/public-api`
  exportaba `COMPANY_ROUTES`, así que un módulo de composición que importara
  stores o tokens desde el API pública podía cerrar un ciclo con las rutas del
  workspace.
- **Decisión**:
  - `COMPANY_ROUTES` deja de exportarse por `public-api.ts`; `app.routes.ts`
    importa el archivo de rutas directamente, como punto de composición.
  - `empresas/public-api` expone los stores (`CompanySalesStore`,
    `CompanyServicesStore`), servicios, tokens, constantes y tipos que necesita
    la composición, sin exportar rutas.
  - Se crea `features/modules/shared/sales` con la página, los modales de venta rápida
    y asistente, el selector de pago y `SALES_ROUTES`.
  - El dominio de ventas, el store, los adaptadores y las constantes siguen en
    `features/applications/company`; el módulo solo compone presentación y providers.
  - `COMPANY_ROUTES` carga `SALES_ROUTES` con `loadChildren`, manteniendo la
    página lazy y sin duplicar el dominio en otro feature.
- **Consecuencias**: la composición de Ventas deja de depender de las rutas de
  empresas y no hay ciclos. El bundle inicial pasa a 552.43 kB (techo 555 kB) y
  el chunk de Ventas sigue lazy (~68 kB). Pedidos del vendedor permanece en
  `features/applications/store`; mover su composición al módulo queda como siguiente fase.

## ADR-64: Composición de Pedidos y POS del vendedor

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: la lista de pedidos, el detalle y el punto de venta del
  vendedor vivían en `features/applications/store` mezclados con el dominio, los stores y
  los adaptadores. El módulo `modules/shared/sales` ya componía Ventas de empresa
  (ADR-63) y era el lugar natural para esta experiencia.
- **Decisión**:
  - Se mueven a `features/modules/shared/sales` las páginas `orders`, `order-detail` y
    `new-order`, junto con los componentes del POS (`client-picker`,
    `create-client-modal`, `order-draft-panel`, `order-info-fields`,
    `order-line`, `product-pick-card`, `product-pick-grid`,
    `quantity-stepper` y `confirm-modal`).
  - `features/applications/store` conserva el dominio, los tipos, las constantes, los
    repositorios, los servicios y los stores (`VendorOrdersStore`,
    `OrderDraftStore`, `ClientSearchStore`, `VendorCatalogStore`).
  - `VENDOR_ROUTES` mantiene los providers de esos stores en el shell para que
    sobrevivan a la navegación y los libere al salir del panel; solo cambian
    las rutas lazy de las páginas al módulo.
  - `recent-orders-table` se queda en `features/applications/store` porque también lo usa
    el inicio del panel; se expone por `vendor/public-api` para el POS y la
    lista del módulo.
  - `vendor/public-api` amplía su superficie con stores, tokens, servicios,
    constantes, tipos y la tabla reciente que consume la composición.
- **Consecuencias**: `modules/shared/sales` compone las dos experiencias de venta y
  `features/applications/store` queda como dominio/estado del panel. El bundle inicial se
  mantiene en 552.43 kB y las páginas siguen en chunks lazy
  (`new-order` ~39 kB, `vendor-routes` ~26 kB). El inicio del vendedor y la
  tabla reciente permanecen en su feature para no acoplar el dashboard al
  módulo.

## ADR-65: Módulo de composición del catálogo

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: la página de productos/servicios de empresa, la tabla del
  catálogo y el modal de alta/edición vivían en `features/applications/company` junto a los
  stores, modelos, constantes y adaptadores. El patrón de módulos ya estaba
  probado con Clientes y Ventas/Pedidos.
- **Decisión**:
  - Se crea `features/modules/company/catalog` con la página `company-products`, la
    tabla `company-catalog-table`, el modal `company-product-modal` y
    `CATALOG_ROUTES`.
  - Los providers (`CompanyProductsStore`, `CompanyServicesStore` y
    `CATALOG_PRODUCT_REPOSITORY`) se mueven de la página a las rutas del módulo.
  - `features/applications/company` conserva stores, modelos, constantes, adaptadores y
    servicios; su API pública expone stores, constantes y tipos del catálogo.
  - `COMPANY_ROUTES` carga `CATALOG_ROUTES` con `loadChildren` en
    `/empresa/productos`, manteniendo la página lazy.
  - El módulo declara su contrato `modules/company/catalog` (`components`, `pages`) y su
    README.
- **Consecuencias**: la administración del catálogo queda separada de la
  infraestructura de empresa y reutiliza el mismo patrón que Ventas/Pedidos. El
  bundle inicial pasa a 552.46 kB (techo 555 kB) y el chunk del catálogo sigue
  lazy (~60 kB). El vendedor conserva sus ofertas y el POS en `modules/shared/sales`;
  una composición de catálogo del vendedor podrá reutilizar este módulo cuando
  exista la vista correspondiente.

## ADR-66: Compras, Gastos y Caja de empresa

- **Fecha**: 2026-10-27
- **Estado**: Aceptado
- **Contexto**: Compras, Gastos y Caja existían solo como rutas "En
  construcción". No había dominio, store ni persistencia, y la UI no podía
  registrar ni consultar la operación financiera básica.
- **Decisión**:
  - Se crea `features/domains/finance` como dominio `domainOnly` con compras, gastos y
    movimientos de caja, constantes, adaptador y `FinanceStore`.
  - Los registros se guardan por tenant en `localStorage` con claves
    `ecom_company_purchases_*`, `ecom_company_expenses_*` y
    `ecom_company_cash_*`; el adaptador descarta registros inválidos y limita
    cada colección a 500 entradas.
  - `FinanceStore` deriva totales del mes, pendientes de pago y saldo de caja;
    las altas y bajas avisan por `NotificationService`.
  - Se crea `features/modules/company/finance` con una página compartida por sección,
    paneles presentacionales de compras, gastos y caja, y las rutas
    `PURCHASES_ROUTES`/`EXPENSES_ROUTES`/`CASH_ROUTES`.
  - `/empresa/compras`, `/empresa/gastos` y `/empresa/caja` cargan el módulo con
    `loadChildren`; los tres módulos del workspace pasan a `status: 'ready'`.
- **Consecuencias**: la operación financiera básica queda disponible sin
  backend nuevo, aislada por tenant y con el mismo patrón de composición que
  Ventas, Catálogo y Clientes. El bundle inicial pasa a 552.63 kB (techo
  555 kB); la página de finanzas sigue lazy (~26 kB). El dominio podrá cambiar
  la persistencia local por endpoints cuando Core Engine los exponga sin tocar
  la composición.

## ADR-67: Cuentas por pagar compartidas por scope

- **Fecha**: 2026-10-28
- **Estado**: Aceptado
- **Contexto**: Cuentas por pagar existía solo para empresa como módulo
  "En construcción"; el vendedor no tenía la sección. El mismo dominio debe
  servir a ambos, pero los datos no pueden mezclarse: empresa ve sus
  obligaciones y cada tienda ve las suyas.
- **Decisión**:
  - Se crea `features/domains/payables` como dominio `domainOnly` con modelos,
    constantes, adaptador y `PayablesStore`.
  - La configuración de scope vive en `shared/payables`
    (`PAYABLES_SCOPE_CONFIG`, `PayablesScopeConfig`), igual que los tokens de
    Clientes; así las rutas eager no arrastran el dominio al bundle inicial.
  - `PayablesStore` resuelve el id con el scope: `tenantId` para empresa y
    `storeId` para tienda del vendedor. Persiste en
    `ecom_company_payables_*` o `ecom_store_payables_*` y limita a 500 cuentas.
  - Se crea `features/modules/shared/payables` con página, formulario presentacional y
    `PAYABLES_ROUTES`; el workspace padre provee el scope.
  - `/empresa/cuentas-por-pagar` y `/vendedor/cuentas-por-pagar` cargan el
    módulo con `loadChildren`. Se añade `store:payables:manage` a permisos de
    vendedor y el módulo `store.payables` al sidebar; `company.payables` pasa a
    `ready`.
- **Consecuencias**: el patrón de módulo compartido con datos por scope queda
  establecido para las siguientes secciones (bancos, códigos de barras,
  créditos y reportes). El bundle inicial queda en 553.23 kB (techo 555 kB) y
  la página sigue lazy. El dominio podrá cambiar la persistencia local por
  endpoints con scope sin tocar la composición.

## ADR-68: Bancos compartidos por scope

- **Fecha**: 2026-10-28
- **Estado**: Aceptado
- **Contexto**: la empresa no tenía un módulo de bancos y el vendedor no podía
  consultar las cuentas de su tienda. El patrón de Cuentas por pagar (ADR-67)
  ya resolvía el aislamiento por tenant/tienda.
- **Decisión**:
  - Se crea `features/domains/banks` como dominio `domainOnly` con cuentas, tipos,
    adaptador y `BanksStore` (alta, edición, borrado y saldo total).
  - `shared/banks` expone `BANKS_SCOPE_CONFIG` y `BanksScopeConfig` para que
    las rutas eager no importen el dominio.
  - Persistencia aislada: `ecom_company_banks_*` para empresa y
    `ecom_store_banks_*` para tienda; límite de 200 cuentas por ámbito.
  - Se crea `features/modules/shared/banks` con página, formulario de alta/edición y
    `BANKS_ROUTES`; el workspace provee el scope.
  - Se añaden `/empresa/bancos` y `/vendedor/bancos`, los módulos
    `company.banks`/`store.banks`, y los permisos `company:banks:manage` y
    `store:banks:manage`.
- **Consecuencias**: empresa y vendedor administran sus propias cuentas con la
  misma UI y sin mezclar datos. El bundle inicial queda en 554.36 kB (techo
  555 kB); la página sigue lazy. El patrón queda listo para Códigos de barras,
  Créditos y Reportes.

## ADR-69: Códigos de barras compartidos por scope

- **Fecha**: 2026-10-28
- **Estado**: Aceptado
- **Contexto**: Códigos de barras era un placeholder de empresa y el vendedor
  no tenía la sección. El patrón de scope de Cuentas por pagar y Bancos ya
  resolvía el aislamiento por tenant/tienda.
- **Decisión**:
  - Se crea `features/domains/barcodes` como dominio `domainOnly` con etiquetas,
    simbologías EAN-13/Code 128, validación/generación, adaptador y store.
  - `shared/barcodes` expone `BARCODES_SCOPE_CONFIG` para no arrastrar el
    dominio desde las rutas eager.
  - Persistencia aislada: `ecom_company_barcodes_*` y
    `ecom_store_barcodes_*`; máximo 500 etiquetas y 100 copias por etiqueta.
  - Se crea `features/modules/shared/barcodes` con página, formulario y
    `BARCODES_ROUTES`; el workspace provee el scope.
  - Se añaden `/empresa/codigos-de-barras` y
    `/vendedor/codigos-de-barras`, los módulos `company.barcodes`/`store.barcodes`
    y el permiso `store:barcodes:manage`.
- **Consecuencias**: empresa y tienda asignan y consultan sus propios códigos
  sin mezclar datos. El bundle inicial queda en 554.52 kB (techo 555 kB); la
  página sigue lazy. El patrón queda listo para Créditos y Reportes.

## ADR-70: Créditos compartidos por scope

- **Fecha**: 2026-10-28
- **Estado**: Aceptado
- **Contexto**: Créditos era un placeholder de empresa y el vendedor no tenía la
  sección. El patrón de scope de Cuentas por pagar, Bancos y Códigos de barras
  ya resolvía el aislamiento por tenant/tienda.
- **Decisión**:
  - Se crea `features/domains/credits` como dominio `domainOnly` con crédito, saldo,
    vencimiento, adaptador y `CreditsStore` (alta, pago y borrado).
  - `shared/credits` expone `CREDITS_SCOPE_CONFIG` para no arrastrar el dominio
    desde las rutas eager.
  - Persistencia aislada: `ecom_company_credits_*` y `ecom_store_credits_*`;
    máximo 500 créditos por ámbito. El saldo se limita al importe original.
  - Se crea `features/modules/shared/credits` con página, formulario y
    `CREDITS_ROUTES`; el workspace provee el scope.
  - Se añaden `/empresa/creditos` y `/vendedor/creditos`, los módulos
    `company.credit`/`store.credit`, y el permiso `store:credit:manage`.
- **Consecuencias**: empresa y tienda controlan sus propios créditos, saldos y
  vencimientos sin mezclar datos. El bundle inicial queda en 554.80 kB (techo
  555 kB); la página sigue lazy. Queda Reportes como último módulo del bloque.

## ADR-71: Reportes compartidos por scope

- **Fecha**: 2026-10-28
- **Estado**: Aceptado
- **Contexto**: Reportes era un placeholder de empresa y el vendedor tenía otro.
  Ambos necesitaban métricas de ventas, pero sobre fuentes distintas y sin
  duplicar la presentación.
- **Decisión**:
  - Se crea `features/domains/reports` como dominio `domainOnly` con `ReportEntry`,
    `ReportDay`, `ReportStatus`, `ReportSnapshot`, un adaptador de agrupación y
    el puerto `REPORTS_DATA_SOURCE` (`snapshot`, `loading`, `load`).
  - `ReportsStore` consume ese puerto y expone snapshot, carga, días recientes
    (máximo 14) y `hasData`.
  - Las fuentes viven en cada workspace: `CompanyReportsSource` lee
    `/orders/empresa` y `VendorReportsSource` los pedidos del vendedor; ambas
    se proveen en la ruta.
  - Se crea `features/modules/shared/reports` con página y `REPORTS_ROUTES`; el
    workspace provee `REPORTS_SCOPE_CONFIG` y la fuente.
  - Se activan `/empresa/reportes` y `/vendedor/reportes`; los módulos
    `company.reports` y `store.reports` pasan a `ready`.
- **Consecuencias**: ambos workspaces comparten la misma presentación de
  reportes sin compartir datos ni endpoints. El bundle inicial queda en
  554.97 kB (techo 555 kB) y la página sigue lazy. Con esto se completa el
  bloque de módulos compartidos por scope.

## ADR-72: Módulo dedicado de Gastos

- **Fecha**: 2026-10-29
- **Estado**: Aceptado
- **Contexto**: Gastos vivía dentro del módulo de finanzas con un modelo plano
  (fecha, categoría, descripción, monto y método). La operación real necesita
  tipos inmediatos/programados/recurrentes, estados, beneficiarios, IVA/IR,
  reportes filtrables y exportación. Compras se está refactorizando en paralelo,
  así que compartir el mismo store aumentaría el riesgo de conflicto.
- **Decisión**:
  - Se crea `features/domains/expenses` como dominio `domainOnly` con modelo,
    constantes, adaptador, store y migración del ledger anterior.
  - `ExpensesStore` aporta CRUD, estados, filtros, paginación, KPIs y categorías
    personalizadas; persiste en `ecom_company_expenses_ledger_*` y migra los
    registros de `ecom_company_expenses_*` la primera vez.
  - Se crea `features/modules/company/expenses` con la página y los modales de alta y
    reporte; `/empresa/gastos` carga este módulo en lugar de la pestaña de
    finanzas.
  - El reporte filtra por período, estado, tipo, categoría, pago y beneficiario,
    exporta CSV compatible con Excel y genera una vista imprimible para PDF.
  - Compras y Caja siguen en `modules/company/finance`; el dominio `finance` no cambia
    en esta entrega.
- **Consecuencias**: Gastos evoluciona sin tocar Compras, con una UI completa y
  datos migrados. El bundle inicial queda en 544.22 kB (techo 555 kB); el chunk
  de Gastos es lazy (~37 kB). El ledger nuevo puede integrarse con finanzas en
  una fase posterior si se unifican los dominios.

## ADR-73: Módulo dedicado de Caja

- **Fecha**: 2026-10-29
- **Estado**: Aceptado
- **Contexto**: Caja vivía como una pestaña del módulo de finanzas, con un
  movimiento plano (fecha, tipo, concepto, monto y método). La operación real
  necesita cuentas de caja y banco, métodos de pago, estados, cierres diarios,
  caja chica y transferencias. Compras se está refactorizando en paralelo, así
  que compartir el mismo store aumentaría el riesgo de conflicto.
- **Decisión**:
  - Se crea `features/domains/cash` como dominio `domainOnly` con modelo,
    constantes, adaptador, store y migración del ledger anterior.
  - `CashStore` aporta CRUD, confirmación/anulación, filtros por período, tipo,
    estado, categoría, método y búsqueda; además deriva KPIs, métodos de pago,
    cierres diarios, saldos por banco y saldo acumulado por movimiento.
  - Persiste en `ecom_company_cash_ledger_*` y migra los movimientos de
    `ecom_company_cash_*` la primera vez.
  - Se crea `features/modules/cash` con la página (KPIs, tabs Movimientos /
    Métodos de pago / Cierres diarios / Caja Chica / Bancos / Transferencias) y
    los modales de alta/edición y reporte. `/empresa/caja` carga este módulo.
  - El reporte filtra por período, tipo, estado, método y búsqueda; exporta CSV
    compatible con Excel y genera una vista imprimible para PDF.
  - Compras sigue en `modules/company/finance`; el dominio `finance` no cambia en esta
    entrega y su ledger de caja solo se usa para migrar.
- **Consecuencias**: Caja evoluciona sin tocar Compras, con una UI completa y
  datos migrados. El dominio puede integrarse con finanzas en una fase posterior
  si se unifican los ledgers.

> **Nota (2026-11-06):** esta implementación quedó sustituida por
> `features/modules/company/finance` + `features/domains/finance`. Los directorios
> `domains/cash` y `modules/cash` se eliminaron por duplicidad y falta de uso;
> `/app/empresa/caja` se compone desde `modules/company/finance`.

## ADR-74: Catálogo de productos y servicios con persistencia server-side

- **Fecha**: 2026-10-30
- **Estado**: Aceptado
- **Contexto**: el QA del módulo Productos / Servicios (R-PS-01/02/03/04)
  confirmó que costo, marca, código de barras, stock mínimo, unidad y estado
  operativo vivían solo en `localStorage`, y que los servicios no sobrevivían a
  una sesión nueva. Core Engine ya define `catalog.servicios`, los metadatos del
  producto y `estado_operativo` separado de la disponibilidad de stock.
- **Decisión**:
  - `CatalogProduct` incorpora costo, marca, código de barras, unidad, compra,
    contenido, tipo de precio/costo, stock mínimo/máximo, garantía, materia
    prima, ubicación, estado operativo y timestamps; el adapter tolera
    snake_case/camelCase y no convierte un costo ausente en `0` (`null`).
  - `CatalogProductService` envía esos campos inline en
    `POST/PATCH /catalog/productos`; `CompanyProductsStore` deja de leer/escribir
    `localStorage` y se hidrata solo con la respuesta del API.
  - Se agrega `CompanyServiceRepository` + `CompanyServiceApiService` contra
    `/catalog/servicios` (listado paginado, alta, edición y baja lógica).
    `CompanyServicesStore` usa la respuesta remota y expone loading/saving/error;
    ya no persiste servicios por tenant.
  - El KPI de valor de inventario queda en `null` y la UI muestra `—` cuando
    algún producto no informa costo, en lugar de un total parcial engañoso.
  - `CompanyCatalogOperationsStore` consume las operaciones del catálogo:
    configuración de inventario (`GET/PUT`), importación CSV validada con vista
    previa y confirmación, escaneo por código, combos, promociones y movimientos
    de inventario. Todos usan los endpoints `/catalog/**` del contrato y
    actualizan la UI solo con la respuesta del backend (R-PS-04).
- **Consecuencias**: el frontend queda alineado con el contrato versionado y la
  persistencia se verifica con una nueva carga de la vista. Si el backend aún no
  despliega los campos, la UI los muestra como incompletos en vez de inventar
  valores. Los endpoints de operaciones viven en
  `environment.apiConfig.endpoints` (`companyServices`, `catalogCombos`,
  `catalogPromotions`, etc.) para ajustarlos sin tocar los stores. El backend
  debe mantener el aislamiento por empresa y la validación de códigos únicos.

## ADR-75: Fronteras entre dominios y aplicaciones

- **Fecha**: 2026-11-06
- **Estado**: Aceptado
- **Contexto**: la auditoría de `features/` detectó que los dominios compartidos
  importaban `applications/auth` y `applications/storage`, y que el grafo de
  features contenía ciclos. Las aplicaciones actuaban como proveedores de
  dominio y la dirección `application → domain` se invertía.
- **Decisión**:
  - Se extrae la sesión y la autorización a `features/domains/session`:
    modelos, `AUTH_REPOSITORY`, `AuthService`, adaptador y `AuthStore`.
    `features/applications/auth` conserva páginas, guards, interceptores y
    rutas.
  - Se extrae el almacenamiento a `features/domains/file-storage`: modelos,
    puerto, servicio, adaptador y `StorageStore`.
    `features/applications/storage` conserva la página y la ruta.
  - Los dominios consumen esas APIs públicas directamente; las aplicaciones
    pueden seguir usando la fachada de su feature de aplicación.
  - Se añaden `R-AR-20` (un dominio no importa una aplicación) y `R-AR-21`
    (sin ciclos de runtime entre features, excluyendo `*.routes.ts`).
  - El ciclo conocido del storefront (`cart` ↔ `products` ↔ `wishlist`) queda
    registrado en el baseline y se resolverá al extraer el dominio de
    storefront en la siguiente fase.
- **Consecuencias**: los dominios dejan de depender de aplicaciones y el motor
  de reglas impide nuevas inversiones o ciclos. Las rutas de login/registro y
  la página de almacenamiento no cambian para el usuario.

## ADR-76: Dominios de catálogo maestro y catálogo de empresa

- **Fecha**: 2026-11-06
- **Estado**: Aceptado
- **Contexto**: `applications/company` concentraba el catálogo administrable y
  `applications/shop` el catálogo maestro, de modo que `modules/company/catalog` y
  otros consumidores dependían de aplicaciones para acceder a modelos, puertos y
  stores. Eso impedía cumplir `R-AR-20`.
- **Decisión**:
  - Se crea `features/domains/catalog` con el modelo `CatalogProduct`, DTO,
    adaptador, puerto `CATALOG_PRODUCT_REPOSITORY` y `CatalogProductService`.
    `applications/shop` conserva la experiencia de storefront y reexporta
    el dominio para sus consumidores.
  - Se crea `features/domains/company-catalog` con productos, servicios, combos,
    promociones, importación CSV y operaciones de inventario: modelos,
    adaptadores, puertos, servicios, stores y constantes.
  - `applications/company` conserva empresa, ventas, invitaciones, portal,
    reportes y logística; ya no exporta el catálogo.
  - `modules/company/catalog`, `modules/company/purchases` y las partes de `modules/shared/sales` que
    usan servicios del catálogo consumen `domains/company-catalog` y
    `domains/catalog`.
- **Consecuencias**: el catálogo deja de depender de aplicaciones y queda
  reutilizable por empresa, tienda y storefront. Las rutas y la UI no cambian
  para el usuario.

## ADR-77: Dominio de ventas y portal de empresa

- **Fecha**: 2026-11-06
- **Estado**: Aceptado
- **Contexto**: `applications/company` concentraba las ventas de empresa y el
  portal de tiendas/pedidos, que consumían `modules/shared/sales`, `modules/company/finance`,
  `modules/shared/reports` y las páginas de empresa. También dependía del contrato de
  órdenes de `applications/cart`.
- **Decisión**:
  - El contrato de órdenes (`OrderResponse`, `OrderItem`, `OrderTimelineEvent`,
    `orderStatusLabel`) se mueve a `features/domains/orders`; `cart` lo reexporta
    para sus consumidores.
  - Se crea `features/domains/company-sales` con modelos, adaptadores, puerto
    `COMPANY_PORTAL_REPOSITORY`, servicio HTTP, fuente de pedidos y stores de
    ventas (`CompanySalesStore`) y portal (`CompanyPortalStore`).
  - `applications/company` conserva empresa, invitaciones, reportes, logística
    y la composición visual del workspace.
  - El portal de tiendas se carga con `company-stores.routes.ts` para que sus
    providers no entren en el bundle inicial.
  - `modules/shared/sales`, `modules/company/finance` y `modules/shared/reports` consumen el dominio
    por su API pública.
- **Consecuencias**: ventas y portal dejan de depender de la aplicación de
  empresa; el contrato de órdenes queda compartido entre storefront y
  backoffice. No cambian rutas ni comportamiento para el usuario.

## ADR-78: Dominio de ventas de tienda

- **Fecha**: 2026-11-07
- **Estado**: Aceptado
- **Contexto**: `applications/store` contenía el POS, pedidos, ofertas,
  catálogo, clientes y reportes de tienda, que `modules/shared/sales` consumía por la
  API pública de la aplicación. Eso mantenía acoplamiento módulo → aplicación.
- **Decisión**:
  - Se crea `features/domains/store-sales` con modelos, adaptadores, puertos,
    servicios, stores de POS/pedidos/ofertas/catálogo y reportes de tienda.
  - `applications/store` conserva el shell, guard, páginas, branding y la tabla
    de pedidos recientes; consume el dominio por su API pública.
  - `modules/shared/sales`, `modules/shared/reports` y el shell de tienda consumen
    `domains/store-sales` en lugar de la aplicación.
  - El estado de branding (`VendorStoreState`) permanece en la aplicación.
- **Consecuencias**: los módulos de tienda ya no dependen de
  `applications/store` para tipos, stores o servicios. El comportamiento y las
  rutas no cambian.

## ADR-79: Dominio de storefront y cierre de ciclos

- **Fecha**: 2026-11-07
- **Estado**: Aceptado
- **Contexto**: `applications/shop`, `applications/cart` y
  `applications/wishlist` se importaban entre sí para compartir producto,
  carrito, wishlist y reseñas, formando un ciclo que `R-AR-21` registraba como
  deuda.
- **Decisión**:
  - Se crea `features/domains/storefront` con modelos (producto, tienda, reseña,
    carrito), adaptadores, puertos, servicios y stores (`ProductStore`,
    `CartStore`, `WishlistStore`, `ReviewsStore`).
  - Las tres aplicaciones conservan páginas, rutas y stores de UI propios y
    consumen el dominio por su API pública.
  - La vista rápida de producto se mueve a `shared/ui/quick-view-modal` con un
    tipo local; así wishlist deja de depender de products.
  - El baseline de `architecture-layers` queda vacío.
- **Consecuencias**: desaparecen los ciclos entre features y el storefront
  comparte una única fuente de producto/carrito/wishlist. Las rutas y el
  comportamiento no cambian.

## ADR-80: Taxonomía de aplicaciones por intención

- **Fecha**: 2026-11-07
- **Estado**: Aceptado
- **Contexto**: los nombres de las aplicaciones no coincidían con sus rutas ni
  con su intención (`products` era el storefront, `stores` el alta, `vendor` la
  tienda y `empresas` la empresa), lo que dificultaba localizar código.
- **Decisión**:
  - `applications/products` → `applications/shop` (experiencia de compra).
  - `applications/stores` → `applications/onboarding` (alta de empresa/tienda).
  - `applications/vendor` → `applications/store` (workspace `/app/tienda`).
  - `applications/empresas` → `applications/company` (workspace `/app/empresa`).
  - Los archivos de rutas pasan a `<feature>.routes.ts` y las constantes a
    `SHOP_ROUTES`, `ONBOARDING_ROUTES`, `STORE_ROUTES` y `COMPANY_ROUTES`.
- **Consecuencias**: el nombre de la carpeta describe la intención y coincide
  con la ruta/rol. Las URLs y el comportamiento no cambian.

## ADR-81: Scopes de módulos compartidos y de empresa

- **Fecha**: 2026-11-07
- **Estado**: Aceptado
- **Contexto**: `features/modules/` era una lista plana donde convivían módulos
  usados por empresa y tienda con módulos exclusivos de empresa, sin que el
  nombre indicara su alcance.
- **Decisión**:
  - `features/modules/shared/<módulo>` para clientes, bancos, cuentas por pagar,
    códigos de barras, créditos, reportes y ventas/pedidos.
  - `features/modules/company/<módulo>` para catálogo, compras, gastos y
    caja/finanzas.
  - Los contratos pasan a `modules/shared/<módulo>` y
    `modules/company/<módulo>`.
  - El motor de gobernanza (`classify`, descubrimiento de contratos y rutas)
    admite módulos anidados.
- **Consecuencias**: el alcance de un módulo se deduce de su ruta. No cambian
  rutas, providers ni comportamiento.

## ADR-82: Alias de imports y limpieza fina

- **Fecha**: 2026-11-07
- **Estado**: Aceptado
- **Contexto**: había cientos de imports con cuatro o más niveles de `../`, lo
  que dificultaba mover archivos y leer dependencias. Además, el adaptador de
  compras superaba las 900 líneas y las etiquetas de estado de pedido estaban
  duplicadas.
- **Decisión**:
  - Se añaden alias en `tsconfig.json`: `@app/*`, `@core/*`, `@shared/*`,
    `@features/*` y `@domains/*`.
  - El motor de reglas resuelve los alias, por lo que `R-CX-6`, `R-AR-20` y
    `R-AR-21` siguen funcionando.
  - Se migran los imports con profundidad ≥ 4 a alias.
  - El reporte de compras (CSV/HTML/paginación) se separa en
    `purchases-report.adapter.ts`.
  - Las etiquetas de estado del POS se toman de `shared/orders`; se elimina la
    tabla duplicada en `store-sales`.
- **Consecuencias**: los imports profundos dejan de ser frágiles y el mayor
  adaptador de compras queda dividido. Las rutas y el comportamiento no cambian.

## ADR-83: Limpieza de clientes y parsing de imports

- **Fecha**: 2026-11-08
- **Estado**: Aceptado
- **Contexto**: el adaptador de clientes superaba 600 líneas, el tipo `Client`
  del POS se confundía con el de la cartera CRM y el extractor de imports del
  motor de reglas no detectaba imports multilínea, dejando pasar violaciones.
- **Decisión**:
  - El cliente del POS pasa a llamarse `PosClient`; `domains/clients.Client`
    sigue siendo la cartera CRM.
  - El parser CSV de clientes se separa en `client-csv.adapter.ts`.
  - `extractImports` admite imports multilínea y se añade una prueba.
  - Los stores pueden consumir `adapters/` y `mocks/`: son funciones/piezas puras
    hacia dentro; las dependencias de infraestructura siguen pasando por puertos
    y servicios.
- **Consecuencias**: las reglas detectan imports reales que antes se escapaban,
  el adaptador de clientes queda dividido y los dos modelos de cliente tienen
  nombres inequívocos.

## ADR-84: Extracción de subcomponentes y adaptadores grandes

- **Fecha**: 2026-11-08
- **Estado**: Aceptado
- **Contexto**: quedaban adaptadores y plantillas por encima de 700–1.000 líneas
  que dificultaban revisar cambios y localizar responsabilidades.
- **Decisión**:
  - `purchases.adapter.ts` se divide en creación/filtros, backend/sanitización
    (`purchases-backend.adapter.ts`) y reportes (`purchases-report.adapter.ts`).
  - Los validadores de operaciones de catálogo salen a
    `company-catalog-operations.validation.ts`.
  - `company-products` extrae la sección de combos y los diálogos de baja.
  - `company-settings` extrae la tarjeta resumen y el formulario de alta de empresa.
  - `company-product-modal` extrae los campos de estado y `company-new-sale-modal`
    extrae su pie de navegación.
  - `purchase-new-modal` extrae el formulario de producto nuevo.
  - Con ello, las plantillas principales quedan por debajo de 700 líneas.
- **Consecuencias**: los archivos principales bajan de tamaño y las piezas
  extraídas son presentacionales o funciones puras con inputs/outputs. No
  cambian rutas ni comportamiento.

## ADR-85: Alinear el acceso con el gateway Core Engine v2

- **Fecha**: 2026-11-30
- **Estado**: Aceptado
- **Contexto**: Core Engine publica `/api/v2` y retiró `/api-proxy` y Basic
  (ADR-0005 del backend). La configuración anterior llama rutas retiradas.
- **Decisión**: usar el gateway directo `/api/v2` en runtime, producción y
  desarrollo. Mantener independiente el API de IA. Versionar el export de
  identidad y compararlo con el proveedor mediante `contract:check` antes de
  integrar contexto de negocio. La sesión del servidor decide el negocio;
  empresa, negocio, tienda y tenant logístico son conceptos distintos.
- **Consecuencias**: sustituye el acceso de ADR-50. El prefijo v2 no garantiza
  paridad de los adapters comerciales existentes. No promover hasta verificar
  stage, manifiestos de dos negocios y el esquema versionado de UI; `config`
  libre sigue siendo datos opacos y no instrucciones de renderizado.

## ADR-86: Contexto de negocio autorizado y composición local

- **Fecha**: 2026-11-30
- **Estado**: Aceptado para implementación del consumidor; aceptación de stage pendiente.
- **Contexto**: empresa, negocio y tienda tenían alcances mezclados. Cambiar un
  signal no modifica el claim del servidor y una respuesta tardía puede devolver
  datos del contexto anterior. El usuario excluyó Core Engine del trabajo.
- **Decisión**:
  - Mantener Angular standalone, lazy loading y NgRx Signal Store. El dominio
    `businesses` valida DTOs en adapters y accede a HTTP mediante puertos.
  - Conservar `tenantId`, `businessId`, `storeId` y tenant logístico separados.
    Los permisos efectivos, incluso vacíos, son la única fuente para permisos.
    No se conserva el fallback por rol; los mocks suministran permisos explícitos.
  - Rotar sesión con `POST /auth/negocio-activo`. Serializar rotaciones para no
    perder un refresh consumido; cancelar lecturas anteriores con `switchMap`.
    Verificar empresa, negocio, vertical y pack/version antes de usar el manifiesto.
  - Cancelar HTTP contextual, vaciar stores privados y separar cachés por usuario,
    empresa, negocio, tienda y permisos. El access token permanece en memoria y
    únicamente el refresh persiste en `sessionStorage`.
  - Componer módulos Angular permitidos desde `CAPABILITY_MODULES`, features,
    capacidades activas y permisos. Un feature desconocido se oculta y genera
    telemetría; no se transforma en ruta ni import arbitrario.
  - `/` dirige a login o aplicación. `/crear-empresa` crea empresa y negocio
    principal una vez; `/app/empresa/negocios` administra negocios adicionales;
    `/crear-tienda` conserva su propio alta. La portada pública de tienda
    redirige a su catálogo resuelto bajo `/tienda/:storeId/shop`.
  - El renderer solo interpreta el formato explícito de `contracts/ui-schema-v1.md`
    en lectura. El JSON libre no implica configuración de pantalla válida.
  - Los módulos operativos heredados sin correspondencia confirmada de feature
    permanecen fuera del registro disponible en modo API. No se fabrican claves
    para volver a habilitarlos. Los módulos administrativos conservan su permiso
    efectivo y contexto propios.
- **Consecuencias**: las pruebas E2E de negocio usan una configuración `e2e-api`
  y HTTP interceptado, separada de los mocks heredados. Ningún test hermético
  prueba el despliegue real. Backend, gateway, permisos de stage y aceptación
  autenticada quedan fuera de lo que puede certificarse desde este frontend.

## ADR-88: Revisión previa al PR con flujos Flowshot

- **Fecha**: 2026-12-03
- **Estado**: Propuesto
- **Contexto**: un diagrama técnico no permite revisar cómo cambia una página
  ni comprobar el recorrido de sus botones y enlaces. El programador necesita
  evidencia de antes y después antes de recibir un cambio publicado en PR.
- **Decisión**: añadir `R-IA-7` a contribuciones de IA. Todo cambio requiere un
  flujo Flowshot presentado al programador antes de publicarlo en un PR. Los
  cambios de interfaz o navegación usan capturas reales de ambas versiones,
  conectadas por acciones y rutas; los cambios sin interfaz usan un flujo técnico
  o documental identificado. Cada PR incluye el informe completo como adjunto
  o enlace accesible al revisor y una vista previa visible. El cuerpo registra
  las revisiones comparadas; una ruta local o instrucciones de reproducción
  por sí solas no bastan. Cada actualización de la propuesta actualiza también
  el informe, las vistas previas y los enlaces antes de publicarse. El informe
  permanece accesible durante la revisión; si caduca, debe reponerse.
- **Consecuencias**: el checklist y la guía operativa incorporan la revisión con
  Flowshot. Los reportes identifican fixtures y condiciones de captura; no
  sustituyen tests ni aprobación de PR, no aceptan baselines automáticamente y
  no constituyen evidencia de stage por haber usado datos locales.
  La comprobación de `R-IA-7` es manual mediante el checklist; el motor de reglas
  no verifica automáticamente la existencia ni la fidelidad del informe.

## ADR-89: Shell multi-vertical por manifiesto de capacidades

- **Fecha**: 2026-12-04
- **Estado**: Aceptado para implementación; validación contra stage pendiente.
- **Contexto**: el backend Core Engine es multi-vertical por capacidades
  (`vertical → pack → capacidades → features`), pero la navegación del frontend
  era un registro estático filtrado solo por rol/permiso. Belleza, dental y
  farmacia no podían operar agenda, lotes ni trazabilidad aunque el tenant
  tuviera la capacidad activa.
- **Decisión**:
  - Añadir el dominio `capabilities` con el manifiesto efectivo
    (`/empresas/:id/features` y `/empresas/:id/negocios/:id/features`), su
    puerto/adaptador y `CapabilitiesStore`. La sesión incorpora `negocioId`.
  - Mover la composición del sidebar a `NavigationStore`: cruza
    workspace, permiso y feature del manifiesto. Las shells solo pintan señales;
    no derivan estado de dominio (R-ST-3).
  - `moduleGuard` exige la feature del módulo. Un módulo sin feature es baseline;
    uno con feature se oculta si el manifiesto no la trae o falla cerrado.
  - El onboarding crea la empresa con `vertical_id`, `pack_codigo`,
    `pack_version` y `region_tributaria`; los campos legacy
    `tipo_empresa`/`modalidad_logistica` quedan opcionales.
  - Añadir `capability-resource`: pantallas declarativas por capacidad
    (columnas, campos, selects remotos y acciones). Agenda, recursos, bloqueos,
    lotes, contratos, suscripciones, mesas, comandas y liquidaciones se registran
    como configuración, no como features duplicados.
  - Alinear catálogo y servicios con `/catalog/items`; el precio y el stock se
    componen best-effort desde pricing e inventory, porque el contrato `item` no
    los expone.
- **Consecuencias**: agregar una vertical o capacidad ya no exige duplicar
  componentes: se registra la feature, el módulo y, si aplica, una configuración
  de `capability-resource`. El bundle inicial queda en **560.32 kB** (techo
  actualizado a 565/575 kB por las rutas de capacidades) porque el registro y
  las pantallas nuevas se cargan de forma perezosa. En la segunda fase se
  añadieron cotizaciones, fidelización, inteligencia, registros clínicos,
  vehículos y las rutas backend `POST /orders/cotizaciones`,
  `POST /orders/vendedor` y `PATCH /orders/:id/estado`; el POS del vendedor usa
  sus ofertas (`/vendedores/me/ofertas`) como unidad vendible. La tercera fase
  incorpora fulfillment por línea (pickup/delivery/onsite/digital/sin entrega),
  accesos digitales por orden, prueba de entrega con evidencia en storage,
  canjes de fidelización, administración de esquemas de registro, edición
  genérica por PATCH y el endpoint backend
  `GET /catalog/items?enriquecido=true` que compone precio/stock sin N+1.

## ADR-90: Fronteras de workspace, vertical, dominio y rol

- **Fecha**: 2026-12-04
- **Estado**: Aceptado.
- **Contexto**: el frontend ya consume el manifiesto multi-vertical, pero seguía
  usando el término `WorkspaceModule` para el registro de navegación. Eso podía
  confundir tres ejes distintos: el scope de operación (workspace), la
  configuración de negocio (vertical/pack), el dominio compartido y la
  autorización por rol/permiso.
- **Decisión**:
  - **Workspace = composition root + scope + guards**. Cada workspace declara
    sus rutas, shell, providers y guards. No es un vertical ni un bounded
    context. Los workspaces actuales son `platform`, `company`, `store` y
    `logistics`.
  - **Vertical = configuración + features**. `vertical → pack → capacidades →
features` viene del backend. Añadir una vertical no crea un workspace ni
    duplica componentes.
  - **Dominio = código compartido**. Catálogo, órdenes, agenda, inventario,
    fidelización, etc. viven en dominios reutilizables; los workspaces solo
    componen contenedores, stores y providers.
  - **Rol = permiso/capacidad**, no diseño de componentes. La UI no decide
    bloques grandes con `if (role === ...)`: usa `hasPermission`,
    `CapabilitiesStore` y composición de contenedores. El backend y RLS siguen
    siendo la autoridad.
  - Renombrar `WorkspaceModule` → `CapabilityModule`, `WORKSPACE_MODULES` →
    `CAPABILITY_MODULES`, `WorkspaceNavigationStore` → `NavigationStore` y el
    feature `workspace-navigation` → `navigation`.
  - Regla de duplicación: se duplica un **contenedor** cuando cambia el flujo,
    el layout o el contrato; no se duplica por cambiar de rol o de workspace.
    Las primitivas presentacionales y el dominio se comparten.
- **Consecuencias**: el registro de navegación describe capacidades, no
  workspaces. Los shells siguen siendo cuatro composition roots. Añadir una
  vertical es configuración; añadir una capacidad nueva exige registrar su
  módulo y, si aplica, su configuración declarativa. La matriz
  `workspace × vertical` no se materializa en código duplicado.

## ADR-91: Storefront personalizable por tienda

- **Fecha**: 2026-12-22
- **Estado**: Aceptado.
- **Contexto**: el backend de tiendas ya expone personalización, tema, plantilla,
  fondo, contenido, SEO y redes, pero el storefront público seguía mostrando una
  home y un chrome genéricos con contenido estático de la plataforma. Las
  tiendas necesitan reflejar su identidad y que el vendedor pueda editarla desde
  ajustes sin duplicar componentes por tienda.
- **Decisión**:
  - Ampliar el dominio `storefront` con los modelos de tema, plantilla, hero,
    secciones, políticas, redes, anuncio y SEO; el adapter público normaliza el
    contrato completo de `GET /tiendas/:id` (incluido `background_movil`) y
    `ProductStore` deriva los valores efectivos con fallbacks.
  - Introducir un `StorefrontShellComponent` lazy bajo `/tienda/:storeId` que
    aplica variables CSS `--tienda-*`, `data-storefront-plantilla`, modo
    claro/oscuro, fondo desktop/móvil, anuncio, favicon y SEO base; al salir
    restaura tema, branding y metadatos.
  - La home renderiza las secciones configuradas (o el orden por defecto de la
    plantilla), sin copy ni categorías hardcodeadas. Header, footer y soporte
    flotante se adaptan al contexto de tienda; el soporte de plataforma no se
    muestra en `/tienda/:storeId`. Las plantillas visuales (`clasica`, `minimal`,
    `boutique`, `mercado`) tienen variaciones CSS comprobables.
  - El panel `/app/tienda/ajustes` edita contenido completo (políticas, redes,
    secciones, anuncio), personalización (plantilla, tema, hero, SEO) y sube la
    imagen SEO por storage; los PATCH envían el cuerpo del contrato vigente.
    Logo y fondo siguen en `/app/tienda/tienda`.
  - El tema del storefront prevalece sobre el toggle global mientras la ruta de
    tienda está activa; las reglas CSS de tema viven fuera de los tokens Glass.
- **Consecuencias**: una tienda puede personalizar su experiencia pública sin
  tocar código. El bundle inicial no crece de forma significativa porque el shell
  y el panel siguen siendo lazy. Las pruebas cubren adapter, store, shell,
  chrome, home, panel y E2E del storefront.

## ADR-92: Datos comerciales y contacto público de la tienda

- **Fecha**: 2026-12-22
- **Estado**: Aceptado.
- **Contexto**: Core Engine expone `PATCH /api/v2/tiendas/{id}` para actualizar
  nombre, descripción y contacto público (correo, teléfono/WhatsApp, dirección,
  ciudad, departamento, país y coordenadas) y proyecta esos campos en
  `GET /api/v2/tiendas/{id}`. El panel de ajustes no ofrecía el formulario y el
  storefront no mostraba el contacto ni consumía las ediciones de nombre y
  descripción.
- **Decisión**:
  - Ampliar `Store` con los campos públicos de contacto (`contactEmail`,
    `contactPhone`, `address`, `city`, `department`, `country`) y
    `VendorStoreProfile` además con `latitude` y `longitude`; los adapters
    normalizan el contrato `snake_case` (`correo_contacto`, `telefono`,
    `direccion`, `ciudad`, `departamento`, `pais`, `latitud`, `longitud`).
  - Añadir `StoreDataInput` y `updateData` al puerto/repositorio de perfil de
    tienda, que envía `PATCH /tiendas/:id` con el cuerpo del contrato y permite
    limpiar contacto o coordenadas con cadenas vacías y `null`.
  - El formulario "Datos de la tienda" en `/app/tienda/ajustes` valida longitudes,
    correo y rango de coordenadas; al guardar refresca el perfil y notifica.
  - La home del storefront renderiza correo, teléfono/WhatsApp, dirección y
    ubicación cuando existen. El nombre y la descripción editados alimentan
    header, catálogo, hero por fallback y SEO.
- **Consecuencias**: el vendedor gestiona identidad y contacto desde un único
  panel y el storefront refleja los cambios sin tocar código. Las fixtures de
  contrato, mocks E2E y pruebas de adapter/store/componentes cubren los campos
  nuevos.

## ADR-93: Contrato real de logística en el frontend (envelope y modalidad híbrida)

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: Core Engine envuelve todas las respuestas públicas `/api/v2`
  en `{ data, meta }` y retiró `modalidad_logistica` de `logistics.envios`
  (el híbrido se representa con `proveedor_tipo = null`). El frontend de
  logística leía las respuestas de mutación sin desenvolver el envelope
  (`EnvioService`, `RutaService`, `IncidenciaService`) y derivaba la modalidad
  de un campo inexistente, por lo que las mutaciones fallaban al interpretar la
  respuesta y la asignación híbrida nunca se ofrecía.
- **Decisión**:
  - Desenvolver las respuestas individuales con `unwrapApiSingleResponse` en
    los servicios de envíos, rutas/paradas e incidencias antes de pasarlas al
    adapter; las listas ya usaban `unwrapApiListResponse`.
  - Derivar `logisticsMode` desde `proveedor_tipo` cuando el backend no envía
    `modalidad_logistica` (`null` → `hibrida`, `empresa` → `propia`,
    `plataforma` → `plataforma`), manteniendo la modalidad explícita para
    respuestas legacy/fixtures.
  - `canAssign` exige además `providerType` nulo: un envío ya asignado no se
    reasigna (`ASIGNACION_FIJA` en backend).
  - Alinear `e2e/api-mock.ts` y las fixtures versionadas al contrato real:
    envelope en las respuestas logísticas y sin `modalidad_logistica`.
- **Consecuencias**: las mutaciones y la asignación híbrida funcionan contra el
  backend real y los mocks dejan de ocultar el fallo. Las pruebas de servicio,
  adapter, contrato y E2E cubren el envelope y la derivación de modalidad.

## ADR-94: Tablero de logística tolerante a capacidades parciales

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: el tablero cargaba envíos, rutas, personal e incidencias con
  un único `forkJoin` todo-o-nada. Un tenant con solo `fulfillment_delivery`
  (por ejemplo `pack_retail_ecommerce`) no tiene `operacion_campo` ni
  `logistica_rutas`, así que los endpoints de campo responden 403 y el tablero
  completo quedaba vacío y sin datos de envíos. Además los botones de acción
  del encabezado no tenían comportamiento y el contador de personal disponible
  incluía colaboradores `en_ruta`.
- **Decisión**:
  - Cargar cada fuente de forma independiente: se omite la que el manifiesto de
    capacidades excluye y, si falla, se degrada a lista vacía conservando el
    resto. El estado expone `error` con alerta y reintento.
  - Enlazar "Nueva ruta" y "Asignar repartidor" a las secciones de rutas y
    repartidores del contexto logístico actual; se retira la acción visual sin
    función.
  - `availableCount` cuenta solo personal `activo`; `en_ruta` tiene su propio
    contador.
- **Consecuencias**: el tablero muestra datos parciales útiles en cualquier
  pack y permite reintentar un fallo sin recargar la página. Pruebas de store y
  componente cubren fallos parciales, estado de error y navegación.

## ADR-95: Selector de envíos pendientes en la prueba de entrega (POD)

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la pantalla de POD obligaba a escribir el UUID del envío a
  mano, sin listar los envíos pendientes ni advertir los que ya tienen
  evidencia; el endpoint de logística ya devuelve `pod_receptor`,
  `pod_capturado_en` y el estado del envío.
- **Decisión**:
  - `PodStore` carga el listado de envíos (`/admin/envios` para admin,
    `/empresarios/me/envios` para empresa) con el puerto genérico de recursos,
    normaliza guía/estado/POD y ofrece solo envíos sin evidencia y no finales.
  - El componente reemplaza el input de UUID por un selector, muestra la guía y
    el estado seleccionados, recarga los envíos tras registrar el POD y limpia
    el formulario.
- **Consecuencias**: el operador elige el envío real y evita intentos sobre
  envíos ya entregados/cancelados o con POD registrado. Pruebas de store y
  componente cubren la carga, el filtrado y el envío del formulario.

## ADR-96: Inicio de empresa por secciones y composición en el frontend

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: `/app/empresa/inicio` era solo una bienvenida y no mostraba los
  signos vitales de la empresa. El backend expone `/analytics/empresa/inicio` y
  `/orders/empresa/resumen?formato=inicio` (ADR-0067 del backend), mientras que
  caja, bancos, gastos, compras y cuentas por pagar viven en `/comercio/*`, el
  inventario en `/admin/inventario`, los envíos en `/empresarios/me/envios` y
  las liquidaciones en `/empresarios/me/liquidaciones`.
- **Decisión**:
  - Componer el Inicio en el frontend con lecturas independientes por sección
    (`commercial`, `orders`, `finance`, `inventory`, `logistics`, `team`) y
    degradación parcial: si una sección falla, las demás siguen visibles y cada
    una conserva su estado de carga/error/vacío (`R-UX-1`).
  - `CompanyHomeStore` (provisto en la ruta lazy) orquesta `rxMethod` y expone
    KPIs, series, alertas y etiquetas en `withComputed`; la página solo pinta y
    emite eventos. El puerto `COMPANY_HOME_REPOSITORY` permite sustituir la
    fuente en pruebas.
  - Los gráficos son componentes presentacionales SVG/CSS (`line-chart`,
    `bar-chart`) con `role="img"`/`aria-label` y sin librerías pesadas, para
    respetar el presupuesto de bundle y la carga diferida.
  - El filtro de empresa es el ámbito por defecto del Inicio; `period` aplica a
    comercial y pedidos (Hoy/7d/30d/Mes). Los repositorios existentes de
    finanzas se reutilizan mediante sus tokens públicos, tolerando envelopes
    `{ data }` en los adapters de solo lectura.
  - El módulo `company.analytics` se gatea con la feature `analitica.negocios`
    emitida por la capacidad homónima (en lugar de `inteligencia.demanda`).
- **Consecuencias**: el Inicio muestra el resumen global sin acoplar el
  backend a un BFF adicional; si el número de llamadas crece, se podrá
  consolidar luego sin cambiar el contrato de cada sección. Las pruebas cubren
  adapter, contrato, servicio HTTP, store, componentes y E2E mockeado.

## ADR-109: Alta de rutas y paradas en el módulo de logística

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la pantalla de rutas solo listaba, cambiaba estado y completaba
  paradas existentes; no permitía crear rutas ni agregar paradas desde la
  consola, aunque `field-service` expone `POST /field/rutas` y
  `POST /field/rutas/:id/paradas`.
- **Decisión**:
  - Ampliar `RutaRepository`/`RutaService` con `create` y `addStop`, enviando
    `nombre`/`descripcion` y `nombre`/`direccion`/`orden`/`tipo`
    respectivamente y desenvolviendo el envelope de respuesta (`R-C-1`).
  - `RutasStore` incorpora `createRoute` y `addStop` con estados
    `creatingRoute`/`addingStop`, selección automática de la ruta creada y
    manejo de errores con notificación.
  - La página usa formularios reactivos tipados: alta de ruta en el encabezado
    y alta de parada dentro del detalle de la ruta seleccionada.
- **Consecuencias**: el equipo logístico crea rutas y paradas sin salir de la
  consola. Pruebas de servicio, store, componente y E2E cubren el flujo nuevo.

## ADR-105: Edición, asignación y baja de rutas con vínculo a envíos

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: las rutas ya permitían crear y cambiar estado/paradas, pero no
  editar nombre/descripción, asignar personal/vehículo ni eliminarlas desde la
  consola. Además, las paradas no exponían `envio_id` ni evidencia POD que
  `field-service` y `logistics-service` usan para coordinar entregas (ADR-0070).
- **Decisión**:
  - Puerto/servicio `RutaRepository` ampliados con `updateRoute`, `deleteRoute`
    y `assignRoute` (`PATCH/DELETE /field/rutas/:id`, `POST .../asignar`).
  - `RutasStore` añade esas mutaciones conservando paradas locales cuando la
    respuesta de ruta no las incluye y actualizando la selección al eliminar.
  - La ficha de ruta incorpora edición, asignación de personal/vehículo y baja;
    el formulario de parada acepta `envioId`, `podReceptor` y `podNotas`.
  - `Parada`/DTO/adapter toleran `envio_id` y campos POD opcionales.
- **Consecuencias**: el flujo de rutas queda completo desde la consola y permite
  vincular paradas a envíos para la integración por eventos. Pruebas de
  servicio/store/componente y E2E (`R-E-48`) cubren el flujo.

## ADR-97: Reporte de incidencias desde la consola de logística

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la pantalla de incidencias solo permitía filtrar, consultar y
  actualizar incidencias existentes; `field-service` ya expone
  `POST /field/incidencias` con `tipo` y `descripcion` obligatorios.
- **Decisión**:
  - Ampliar `IncidenciaRepository`/`IncidenciaService` con `create`, que envía
    `tipo`/`descripcion` y referencias opcionales (`personalId`, `vehiculoId`,
    `rutaId`) y desenvuelve el envelope.
  - `IncidenciasStore` incorpora `createIncident` con estado `creating`,
    inserción al inicio, selección automática y notificación de éxito/error.
  - La página añade un formulario reactivo de alta con tipo y descripción.
- **Consecuencias**: el equipo puede reportar incidencias desde la consola sin
  salir del módulo. Pruebas de servicio, store, componente y E2E cubren el
  flujo.

## ADR-106: Referencias de personal, vehículo y ruta en incidencias

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: `field-service` admite `personalId`, `vehiculoId` y `rutaId` al
  crear/actualizar incidencias, pero la consola solo capturaba tipo y
  descripción y la resolución no permitía corregir las referencias.
- **Decisión**:
  - El formulario de alta incluye campos opcionales de personal, vehículo y
    ruta; se envían en `POST /field/incidencias`.
  - `IncidenciaChanges`, `IncidenciaService` y `IncidenciasStore` aceptan las
    referencias en `PATCH /field/incidencias/:id`, enviando `null` cuando se
    limpian.
  - La ficha sincroniza un formulario reactivo de referencias con la incidencia
    seleccionada y lo guarda junto con estado/resolución.
- **Consecuencias**: las incidencias quedan vinculadas a recursos operativos y
  pueden corregirse desde la consola. Pruebas de componente/servicio y E2E
  (`R-E-49`) cubren alta y edición.

## ADR-98: Alta de repartidores desde la consola de logística

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la pantalla de repartidores solo listaba y filtraba personal;
  `field-service` expone `POST /field/personal` con `nombre`, `cargo` y datos
  opcionales de contacto.
- **Decisión**:
  - Ampliar `PersonalRepository`/`PersonalService` con `create`, que envía
    `nombre`/`apellido`/`cargo`/`telefono`/`email` opcionales y desenvuelve el
    envelope.
  - `PersonalStore` incorpora `createEmployee` con estado `creating`,
    inserción al inicio, selección automática y notificación.
  - La página añade un formulario reactivo de alta (nombre, apellido, cargo,
    teléfono, correo) con validación de correo opcional.
- **Consecuencias**: el equipo incorpora repartidores desde la consola. Pruebas
  de servicio, store, componente y E2E cubren el flujo nuevo.

## ADR-104: Edición y baja de personal de reparto

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: el alta de repartidores ya existía, pero la ficha solo mostraba
  información y no permitía corregir datos, cambiar disponibilidad ni dar de
  baja lógica, aunque `field-service` expone `PATCH/DELETE /field/personal/{id}`.
- **Decisión**:
  - `CambioPersonal` y métodos `update`/`remove` en el puerto y servicio de
    personal; `PersonalStore` añade `updateEmployee`/`deleteEmployee` con estado
    `saving`, reemplazo en lista, selección de respaldo y notificaciones.
  - La ficha del colaborador incorpora formulario reactivo de edición
    (nombre, apellido, cargo, estado, teléfono, correo) sincronizado con la
    selección y acción de eliminación lógica.
- **Consecuencias**: el empresario administra el ciclo de vida del personal
  desde la consola sin salir del módulo. Pruebas de servicio/store/componente y
  E2E (`R-E-47`) cubren edición, cambio de estado y baja.

## ADR-99: Pedidos en ruta con datos reales de field-service

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la sección "Pedidos en ruta" era una página "En construcción",
  aunque `field-service` expone `GET /field/pedidos` y
  `PATCH /field/pedidos/:id/estado` para los pedidos de entrega en campo.
- **Decisión**:
  - Nuevo modelo/DTO/adapter/repositorio/servicio `Pedido` con estados
    `pendiente`, `asignado`, `en_camino`, `entregado`, `fallido`, `cancelado`
    y tolerancia a snake_case/camelCase/envelopes.
  - `PedidosStore` carga la lista, filtra por estado, resume totales y permite
    cambiar estado con motivo notificando éxito/error.
  - La ruta `/pedidos` de logística sustituye el placeholder por una vista
    maestro-detalle real con estados de carga/vacío/error.
- **Consecuencias**: el subapartado deja de ser placeholder y consume datos
  reales de field-service. Pruebas de adapter/contrato/servicio/store/componente
  y E2E (`R-E-42`) cubren el flujo.

## ADR-100: Mapa de clientes con datos reales de field-service

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la sección "Mapa de clientes" era una página "En construcción";
  `field-service` ya expone `GET /field/clientes` con contacto, dirección y
  coordenadas.
- **Decisión**:
  - Nuevo modelo/DTO/adapter/repositorio/servicio `ClienteLogistico` con
    tolerancia a snake_case/camelCase/envelopes y `ClientesStore` con búsqueda,
    selección y derivación de marcadores para el mapa.
  - La ruta `/mapa-clientes` de logística reemplaza el placeholder por una
    vista con resumen, búsqueda, lista de clientes y `MapPanelComponent`
    reutilizado con marcadores de clientes geolocalizados.
- **Consecuencias**: el subapartado consume datos reales y muestra ubicaciones
  reportadas sin añadir un mapa nuevo. Pruebas de adapter/contrato/servicio/
  store/componente y E2E (`R-E-43`) cubren el flujo.

## ADR-101: Reportes de logística con resumen agregado del backend

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la sección "Reportes" era una página "En construcción". El
  backend incorpora `GET /api/v2/logistica/reportes` con conteos por estado y
  montos consolidados bajo RLS.
- **Decisión**:
  - Nuevo modelo/DTO/adapter/repositorio/servicio `ResumenLogistica`, con
    normalización de conteos y montos string a número.
  - `ReportesStore` carga el resumen y deriva porcentaje de entregadas y
    desglose por estado.
  - La ruta `/reportes` reemplaza el placeholder por tarjetas y barras por
    estado con estados de carga/vacío/error.
- **Consecuencias**: Reportes muestra cifras reales sin datos hardcodeados.
  Pruebas de adapter/contrato/servicio/store/componente y E2E (`R-E-44`)
  cubren el flujo.

## ADR-102: Zonas de cobertura logística con CRUD real

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la sección "Zonas" era una página "En construcción". El
  backend incorpora `logistics.zonas` y el CRUD autenticado bajo
  `/api/v2/logistica/zonas` (ADR-0068 del backend).
- **Decisión**:
  - Nuevo modelo/DTO/adapter/repositorio/servicio `Zona`, con normalización de
    snake_case/camelCase/envelopes y payloads de creación/actualización.
  - `ZonasStore` gestiona carga, búsqueda, filtro por estado, selección y
    mutaciones crear/actualizar/alternar/eliminar con estados de guardado y
    error.
  - La ruta `/zonas` reemplaza el placeholder por una pantalla con contadores,
    lista filtrable, formulario de alta y edición/borrado lógico de la zona
    seleccionada.
- **Consecuencias**: Zonas consume datos reales y permite administrar la
  cobertura por empresa. Pruebas de adapter/contrato/servicio/store/componente
  y E2E (`R-E-45`) cubren el flujo.

## ADR-103: Configuración operativa de logística con persistencia real

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: la sección "Configuración" era una página "En construcción". El
  backend incorpora `logistics.configuracion` y `GET/PATCH
/api/v2/logistica/configuracion` con RLS por empresa (ADR-0069 del backend).
- **Decisión**:
  - Nuevo modelo/DTO/adapter/repositorio/servicio `ConfiguracionLogistica`, con
    defaults (`configurada=false`) y normalización de campos snake_case/camelCase.
  - `ConfiguracionStore` carga el ajuste, deriva estado/contacto/hora de corte y
    reglas activas, y guarda cambios parciales con estados de guardado/error.
  - La ruta `/configuracion` reemplaza el placeholder por un formulario validado
    (nombre, contacto, hora de corte HH:MM y reglas) con resumen y reintento.
- **Consecuencias**: Configuración persiste por empresa y muestra datos reales.
  Pruebas de adapter/contrato/servicio/store/componente y E2E (`R-E-46`) cubren
  el flujo.

## ADR-108: Visualización y descarga de evidencia POD

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: el selector de envíos pendientes de POD permite registrar
  receptor y evidencia, pero los envíos con POD desaparecían del selector sin
  que la consola mostrara la evidencia registrada ni permitiera descargarla.
- **Decisión**:
  - `PodShipment` expone `podNotas`, `podFotoObjetoId`, `podFirmaObjetoId` y
    `podCapturadoEn` normalizados desde `EnvioResponseDto`.
  - `PodStore` actualiza la fila con la respuesta del POST localmente,
    selecciona el siguiente envío pendiente y calcula `registeredShipments`.
  - Nueva acción `downloadEvidence` consulta `GET /storage/objetos/:id/descarga`
    y expone la URL firmada para abrir la evidencia.
  - La página muestra la lista de POD registrados con receptor, notas y botones
    de descarga de foto/firma.
- **Consecuencias**: el flujo de POD se cierra sin perder la evidencia tras el
  registro. Pruebas de store/componente y E2E (`R-E-51`) cubren registro,
  actualización local y descarga vía storage.

## ADR-107: Filtros y paginación keyset de envíos conectados al backend

- **Fecha**: 2026-12-29
- **Estado**: Aceptado.
- **Contexto**: el backend de envíos incorpora filtros `estado`, `empresa_id`,
  `negocio_id`, `cursor` y `limite` (PR core #1227), pero la consola filtraba
  solo en memoria y no paginaba.
- **Decisión**:
  - `FiltrosEnvio` y `EnvioRepository.listAdmin/listCompany` aceptan filtros
    opcionales; `EnvioService` los serializa como query params snake_case.
  - `EnviosStore` carga con los filtros activos, calcula `hasMore`/`nextCursor`
    con el último id y añade `loadMore` keyset que deduplica y appende.
  - La página de envíos expone filtros de empresa/negocio (admin), tamaño de
    página, recarga al cambiar filtros y botón "Cargar más".
- **Consecuencias**: los listados grandes dejan de traer todo en memoria y
  respetan el contrato del backend. Pruebas de servicio/store/componente y E2E
  (`R-E-50`) cubren query params, filtro y carga incremental.

## ADR-110: Refresco visual editorial desde la guía de colecciones

- **Fecha**: 2026-12-30
- **Estado**: Aceptado.
- **Contexto**: la interfaz usaba gradientes violeta/azul, cristal muy redondeado y
  sombras amplias que se alejaban del lenguaje editorial de la tienda. La guía
  visual `Colecciones.html` (propuesta 03) define una paleta más contenida:
  tinta `#101114`, papel `#ffffff`, niebla `#f3f5f7`, línea `#dfe3e8`, texto
  secundario `#56606f`, acento azul eléctrico `#0055ff` y modo oscuro
  `#0a0a0a`/`#222222`/`#353535`; tipografías Outfit (títulos), Plus Jakarta Sans
  (texto), Anton (display de campaña) y Playfair Display (editorial), con botones
  tipo píldora, tarjetas de radio contenido y foco azul.
- **Decisión**:
  - Centralizar la paleta en `tailwind.config.js` (`ink`, `paper`, `canvas`,
    `line`, `muted`, `soft`, escala `slate`, `surface`, `accent`) y las familias
    tipográficas `display`/`editorial`, manteniendo los tokens Glass como única
    fuente de superficies, primitivos y fallback (`R-UX-5`, `R-UX-7`, `R-UX-8`).
  - Reestilizar los tokens `--glass-*` y primitivos globales en `src/styles.css`
    con superficies claras, bordes finos, radios 10/16 px, sombras contenidas,
    botones píldora y acentos azul eléctrico; se añade `.btn-dark` y
    `.badge-accent` para las acciones/etiquetas de alto contraste de la guía.
  - Renovar storefront, tarjetas de producto, cabecera, pie y pantallas de
    acceso con el lenguaje editorial (hero tinta con titular display, pestañas
    de categoría con subrayado, filtros píldora, tarjetas de producto limpias,
    footer minimalista) y alinear los valores por defecto de `DEFAULT_STORE_THEME`
    a la paleta de la guía. El storefront conserva sus overrides propios
    `--tienda-*` y el modo oscuro respeta la preferencia global (R-UX-3).
- **Consecuencias**: la app gana consistencia visual y contraste sin introducir
  librerías ni romper el sistema Glass; las capturas de regresión visual deben
  actualizarse y las tiendas personalizadas conservan su tema guardado. Los
  tokens nuevos quedan disponibles para futuras pantallas sin colores crudos.
- **Ampliación (fase 2)**: se normalizaron radios, pesos y títulos en backoffice
  y modales; se rediseñaron sidebar, wishlist, carrito, checkout, confirmación,
  búsqueda y recuperación de contraseña; se retiraron los acentos violeta/verde
  antiguos del catálogo y gráficos; y `store-settings` incorpora los preajustes
  `Cota` y `Casa Lino` de la guía (con la plantilla `boutique` en Playfair).
- **Ampliación (fase 3)**: el hero del storefront usa el fondo multimedia real
  de la tienda (imagen/video del shell) con velo editorial y ficha de producto
  destacado; se añade regresión visual de superficies principales
  (`e2e/surfaces.visual.spec.ts`: login claro/oscuro, hero con multimedia,
  catálogo, planes, analítica y ajustes de tienda) y se completa la limpieza de
  toasts, bordes de acento y matices residuales del backoffice.
- **Ampliación (fase 4, fidelidad de la guía)**: el storefront reproduce la
  esencia de `Colecciones.html`: header de tienda con wordmark, navegación
  editorial y buscador; hero a sangre con el fondo multimedia dentro del propio
  hero (no como fondo de toda la página), titular Anton o Playfair, hotspots y
  ficha de producto; catálogo con título `Catálogo`, tabs y controles en línea;
  badges `Nuevo`; preajuste Casa Lino con superficies, bordes, botones y footer
  derivados del tema de la tienda. La portada ya no vierte la imagen de fondo
  sobre las secciones de contenido, evitando pérdida de contraste.
- **Ampliación (fase 5, acceso y alta)**: las pantallas de login, registro y
  creación de empresa adoptan el mismo lenguaje editorial: cards opacas de
  papel con borde fino y radio 18 px (sin cristal translúcido ni glow), línea
  superior de acento azul, títulos Outfit extrabold, inputs y botones píldora,
  y marca TectoWave contenida sobre el escenario tinta/azul. La regresión
  visual incluye la card de creación de empresa.
- **Ampliación (fase 6, onboarding TectoWave C Azul)**: `/crear-empresa` pasa
  a un layout de dos columnas (55 % video sticky a la izquierda y 45 % panel de
  formulario a la derecha; en `<=960px` video arriba y formulario debajo) con
  la paleta azul oscuro/cian de la guía y el video real dentro de
  `app-media-background` con `object-fit: contain` (el valor por defecto
  `cover` se conserva para el resto de consumidores) y
  `QUANTUM_ONBOARDING_BACKGROUND`. El stepper horizontal accesible, el modal de
  alta de producto y la dropzone compacta (`dense`) acompañan al formulario;
  los pasos de empresa/negocio/tienda se compactan en dos columnas en
  escritorio sin alterar validaciones ni el flujo de `StoreWizardStore` y
  `AuthStore`. La regresión visual de creación de empresa se actualiza.

## ADR-111: Enlace compartible para crear tienda desde Personal

- **Fecha**: 2026-12-30
- **Estado**: Aceptado (implementado)
- **Contexto**: el empresario creaba las tiendas en `/app/empresa/tiendas` y
  luego invitaba personal con una tienda existente. Se necesita un enlace que
  pueda compartir para que otras personas creen su propia tienda asociada al
  negocio activo.
- **Decisión**:
  - La pestaña **Invitaciones** de `/app/empresa/personal` muestra una tarjeta
    con el enlace vigente del negocio activo, copiar/compartir por WhatsApp,
    generar uno nuevo (revoca el anterior) y revocarlo.
  - El enlace abre la ruta pública `/crear-tienda/:token`. La persona crea su
    cuenta (correo, nombre y contraseña de 12+ caracteres) o continúa con su
    sesión; después registra el nombre/descripción de su tienda con
    `POST /vendedores/tienda`. Al crearse la tienda se renueva la sesión para
    entrar al panel `/app/tienda/inicio`.
  - La ruta `/crear-tienda/**` de Firebase se sirve con `invitacion.html` para
    que el enlace tenga vista previa al compartirse, y la app oculta el chrome
    público en `crear-tienda` como en las demás superficies de invitación.
  - También se conecta el botón «Aceptar con mi cuenta actual» de
    `/incorporacion/:token` al endpoint real y el reenvío de invitaciones al
    endpoint de renovación del backend.
  - Se retira la página y el servicio legacy de invitaciones de vendedor
    (`/i/:token`, `/registro/vendedor`); esas rutas redirigen a
    `/incorporacion/:token` y el gateway deja de declarar la política de
    `/empresas/:id/invitaciones/vendedores`.
- **Consecuencias**: el empresario ya no necesita crear la tienda antes de
  invitar; el backend conserva la autoridad de cupos, slugs y asociación al
  negocio. Los enlaces son revocables y vencen en 7 días.
