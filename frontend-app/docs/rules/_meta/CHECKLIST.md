# CHECKLIST — Revisión de PR

> Resumen ejecutable de [`rules/test/`](../test/README.md),
> [`rules/architecture/`](../architecture/README.md),
> [`rules/frontend/`](../frontend/README.md), [`rules/ui/`](../ui/README.md),
> [`rules/security/`](../security/README.md), [`rules/git/`](../git/README.md)
> y [`rules/ai/`](../ai/README.md).
> Copiar en la descripción del PR y marcar. Cada ítem remite a su regla.

## 1. Identificar tipo de cambio → capas obligatorias

Matriz completa en [`06-estandares-cobertura.md`](../test/06-estandares-cobertura.md). Marcar las capas ✅ que aplican:

| Tipo de cambio              | Unit puro           | Componentes      | Contrato            | E2E              |
| --------------------------- | ------------------- | ---------------- | ------------------- | ---------------- |
| Adapter / utilidad / modelo | ✅                  | —                | ✅ (si toca borde)  | —                |
| Store / servicio HTTP       | ✅                  | —                | ✅ (si consume API) | —                |
| Componente con lógica       | —                   | ✅               | —                   | —                |
| Formulario                  | ✅ (validación)     | ✅ (interacción) | —                   | ✅ (si es flujo) |
| Flujo de usuario nuevo      | ✅ (lo que aplique) | ✅               | —                   | ✅               |
| **Bug en producción**       | ✅ regression       | ✅ si es de UI   | si aplica           | si es visible    |
| Seguridad / sesión          | ✅                  | ✅               | —                   | ✅ (auth)        |

## 2. Universales (todo PR)

- [ ] **R-IA-7** — Informe Flowshot de antes y después presentado al programador antes de publicar; cada PR incluye adjunto o enlace funcional al informe completo y vista previa visible, con base/cabeza y acceso para el revisor. Rutas locales o solo instrucciones no cumplen. Para UI/navegación, pantallas reales conectadas por acciones y rutas; para otros cambios, flujo técnico/documental identificado. Informe y enlaces actualizados para la cabeza vigente y disponibles durante la revisión.
- [ ] **R0** — Los tests asientan el requisito, no la implementación (nada de "actualizar el expected para que pase").
- [ ] **R-U-2/R-U-3** — Nombres `debe <comportamiento> cuando <condición>`; un escenario por `it`.
- [ ] **R-FL-3** — Nada depende de la timezone de la máquina (`TZ` fija en Vitest).
- [ ] **R-COV-1** — La cobertura no baja respecto a `main`.
- [ ] **R-COV-2** — Todo archivo de lógica tocado tiene `*.spec.ts` (o excepción documentada).
- [ ] **R-COV-5** — Las líneas cambiadas tienen cobertura ≥ 80% (`npm run coverage:diff`).
- [ ] **R-GC-5** — Verificación del ámbito en verde antes del commit: `npx prettier --check .`, `npm run build` y `npm test`.
- [ ] **R-DO-1/6/7/8/9** — README raíz al día, áreas de `docs/rules`, directorios importantes con README, docs sincronizadas y cobertura del motor sin deuda.

## 3. Arquitectura ([`architecture/`](../architecture/README.md))

- [ ] **R-AR-1** — El código vive en `core/`, `shared/`, `layout/` o en `features/applications/<feature>/`, `features/domains/<feature>/` y `features/modules/<module>/` (con `pages/`/`components/` por rol).
- [ ] **R-AR-2** — `core/`/`shared/`/`layout/` no importan `features/`; `core/` no usa `shared/`; el feature vecino se consume por su API pública.
- [ ] **R-AR-3** — La infraestructura se consume por puerto + `InjectionToken` cableado en `app.config.ts` (transversales) o en los `providers` de la ruta lazy del feature (ADR-21).
- [ ] **R-AR-4** — Las respuestas externas pasan por un adapter; el dominio no conoce `snake_case` ni envelopes.
- [ ] **R-AR-5** — El estado compartido vive en `signalStore`; derivados en `withComputed`.
- [ ] **R-AR-6** — Componentes standalone; rutas lazy por feature (`R-AR-12`).
- [ ] **R-AR-7** — Formularios con `ReactiveFormsModule`; sin `ngModel` de negocio.
- [ ] **R-AR-8** — Sin `HttpClient` en componentes.
- [ ] **R-AR-9** — Errores traducidos y notificados; sin `alert`/`confirm`.
- [ ] **R-AR-10** — Suscripciones y listeners de `window`/`document` liberados (`takeUntilDestroyed`/`DestroyRef`/`ngOnDestroy`).
- [ ] **R-AR-11** — Sin hosts/URLs hardcodeados; configuración en `environment`/`core/config`.
- [ ] **R-AR-12** — El feature declara `<feature>.routes.ts`; `app.routes.ts` lo compone con `loadChildren`.
- [ ] **R-AR-13** — `core/` sin UI ni negocio y sin importar `features/`.
- [ ] **R-AR-14** — Cada unidad lógica con ≥ 2 archivos vive en su subcarpeta `<unidad>/` dentro de la capa.
- [ ] **R-AR-15** — Componentes/directivas sin `constructor` ni `ngOnInit`/`ngOnDestroy`; DI con `inject()` y limpieza con `DestroyRef`.
- [ ] **R-AR-16** — Cada feature cumple su contrato de capas, API pública y forma de páginas/componentes.
- [ ] **R-AR-23** — Las features operativas de Retail no usan `localStorage`/`sessionStorage` ni importan fixtures o mocks; sus datos viven en Core Engine.

## 4. Nomenclatura ([`02-naming.md`](../architecture/02-naming.md))

- [ ] **R-NC-1/2** — Archivos `kebab-case` con sufijo por tipo y plantilla/estilos hermanos.
- [ ] **R-NC-4/5** — Clases `PascalCase`; selectores `app-*`.
- [ ] **R-NC-8** — Commit en Conventional Commits (remite a `R-GC-1`).
- [ ] **R-NC-9/10** — DTO `Backend...DTO` separado del modelo; sin `any`.
- [ ] **R-NC-11/12** — Claves `ecom_*`; rutas `kebab-case`.

## 5. Frontend / ingeniería ([`frontend/`](../frontend/README.md))

- [ ] **R-CX-1/2** — Capas y dependencia hacia dentro; la infraestructura por puerto/adaptador.
- [ ] **R-CX-3/4** — Lógica fuera de componentes; modelo de dominio puro.
- [ ] **R-CX-5/6** — Casos de uso con nombre de dominio; fronteras de feature respetadas.
- [ ] **R-SO-1/5/6/8** — SRP y DIP; presentacionales (_dumb_) sin stores/servicios de dominio; contenedores (_smart_) en `pages/`.
- [ ] **R-SH-1/3/4** — Qué va en `shared/` (≥2 consumidores); `shared/` no importa features; servicios transversales en `core/`.
- [ ] **R-LZ-1/2/3** — Rutas lazy; `@defer` con trigger y `@placeholder` para UI pesada.
- [ ] **R-HI-2/3/4** — Si hay SSR: hidratación incremental y código seguro para servidor. _(Hoy no aplica: sin SSR.)_
- [ ] **R-ST-1/3/4** — Una fuente de verdad; derivados en `withComputed`; mutaciones con `patchState`.
- [ ] **R-ST-5/6/7** — `rxMethod` para HTTP; alcance del store; persistencia en `withHooks`.
- [ ] **R-PF-1/2/3** — Build dentro de budgets; `NgOptimizedImage`; rutas lazy.
- [ ] **R-PF-4/6/7** — Sin trabajo pesado en plantilla; sin sondeo; zoneless (sin `zone.js`).
- [ ] **R-PF-8** — Lighthouse en CI con umbrales mínimos (performance, accesibilidad, best-practices, SEO).

## 6. UI/UX ([`ui/`](../ui/README.md))

- [ ] **R-AC-1/2/3** — Nombre accesible, teclado y foco; modales con `role="dialog"` y cierre con Escape.
- [ ] **R-AC-4/5/6** — Imágenes con `alt`, contraste AA y `prefers-reduced-motion`; axe en E2E (`R-E-25`).
- [ ] **R-UX-1** — Estados de carga/error/vacío definidos.
- [ ] **R-UX-3/5/6** — Dark mode, tokens de `tailwind.config.js` y `SeoService`.
- [ ] **R-UX-7** — Glass centralizado: sin redefinir tokens, utilidades ni primitivos.
- [ ] **R-UX-8** — Adopción: superficies principales con Glass/primitivo y backlog sin crecer.

## 7. Seguridad ([`security/01-seguridad.md`](../security/01-seguridad.md))

- [ ] **R-SE-1** — JWT en `Authorization: Bearer`; access token en memoria; refresh (si existe) persistido con justificación, rotativo y revocable.
- [ ] **R-SE-2/4** — Sin secretos en el bundle ni datos sensibles en consola.
- [ ] **R-SE-3** — Sin `bypassSecurityTrust*`/`innerHTML` con datos de usuario sin sanitizar.
- [ ] **R-SE-5** — `npm audit --audit-level=high` sin `high`/`critical`.
- [ ] **R-SE-9** — CSP estricta, terceros minimizados y tokens fuera de URLs/logs.

## 8. Unit y componentes

- [ ] **R-U-5/6/7** — Adapters probados con todos los shapes, fallback y tipos numéricos.
- [ ] **R-U-8/9/10** — Stores: transiciones, derivados boundary y `localStorage` aislado.
- [ ] **R-U-11/12/13** — Servicios con `HttpTestingController`; errores; guards/interceptors por rama.
- [x] **R-CP-1/2/4** — Componentes con lógica: guard de spec hermano con TestBed, `data-testid` y dobles en `providers`.
- [x] **R-CP-6/8** — Estados de carga/error/vacío y validación de formularios cubiertos por la suite de componentes.

## 9. Contrato y E2E (cuando apliquen)

- [x] **R-C-1/3** — Envelope del backend soportado; respuesta normalizada a modelo de dominio.
- [x] **R-C-4** — Fechas ISO 8601 UTC; conversión local en UI.
- [x] **R-C-8** — Fixtures de contrato versionados y pruebas `*.contract.spec.ts` por adapter de backend.
- [ ] **R-E-9/11** — Cero errores de consola; selectores estables (`data-testid`).
- [ ] **R-E-12** — Suite hermética (fixtures/mocks, no backend de producción).

## 10. Si es bug (antes de todo lo anterior)

- [ ] **R-REG-1** — Primero el test que FALLA con el bug (rojo), luego la fix (verde); marcado `regression: <id>`.
- [ ] **R-REG-2** — El test de regresión asienta el requisito correcto (R0).
- [ ] **R-REG-3** — ¿Faltaba otra capa que lo hubiera detectado? Si sí, agregarla.

## 11. Antes de merge (CI)

- [ ] **G-1** unit + componentes en verde (`npm test`).
- [ ] **G-2** cobertura ≥ umbral (`R-COV-1`) — configurado en `angular.json`.
- [ ] **G-3** `npm run typecheck` + `npm run build` en verde (tipos + budgets).
- [ ] **G-4** formato (`prettier --check .`).
- [ ] **G-5** lint sin warnings (`eslint . --max-warnings=0`) — `eslint.config.mjs`.
- [ ] **G-6** E2E de flujos (`npm run e2e`) — Playwright en CI.

## 12. Git — antes de subir ([`rules/git/`](../git/README.md))

- [ ] **R-GB-1/2** — Rama corta `tipo/...` desde `main`; nada commiteado directo a `main`.
- [ ] **R-GA-1/2/3** — Stage con rutas explícitas y revisado (`git diff --cached --stat`).
- [ ] **R-GA-4/5** — Ni artefactos ni secretos en el stage; sin `git add -f` injustificado.
- [ ] **R-GC-1/2/3/4** — Conventional Commits en español, unidad temática, ID de regla citado.
- [ ] **R-GC-7** — Sin `--amend`/rebase de commits ya publicados.
- [ ] **R-GP-1/7** — `git log origin/main..HEAD` leído: solo commits propios y previstos.
- [ ] **R-GP-3/4/5** — Sin force a `main`, sin WIP subido, `pull --rebase` si diverge.
- [ ] **R-PR-4/6/7** — Cuerpo con evidencia; checks verdes en la cabeza; merge `--rebase`.
- [ ] **R-PR-8** — Rama eliminada al cerrar.

## 13. Release ([`rules/cd/`](../cd/README.md))

- [ ] **R-GB-3/R-CD-3** — Versión preparada en rama `chore/release-X.Y.Z`, mergeada por PR; tag **anotado** `vX.Y.Z` sobre `main`.
- [ ] **R-CD-3** — `npm run release:readiness` sin release pendiente (o release/tag preparado).
- [ ] **R-CD-3** — `npm run release:check -- --tag vX.Y.Z` en verde.
- [ ] **R-CD-3** — `release.yml` en verde: tag/procedencia/versiones y `ci.yml` del mismo SHA.
- [ ] **R-CD-1/2** — Artefacto de release construido con `npm ci` + `npm run build`; sin secretos.

> Estado actual de los gates: ver [`AUDIT.md`](./AUDIT.md) (snapshot).
