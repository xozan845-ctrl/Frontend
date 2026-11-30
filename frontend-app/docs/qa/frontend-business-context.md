# Refactorización del consumidor de identidad

Fecha: 2026-11-30. Alcance: Frontend y CTA de `landing-proeyect`.
Por instrucción del usuario, Core Engine está excluido: no se edita, publica,
integra ni promueve su código en esta entrega. No hay compatibilidad con rutas
antiguas ni fallback de permisos por rol en la política de autorización.

## Comportamiento implementado

- Gateway directo `/api/v2`, export de identidad versionado y comparador de
  nueve operaciones con referencias transitivas. Dos fixtures HTTP locales de
  manifiesto también se validan contra ese export.
- Sesión con empresa, negocio, tienda y empresa logística separados. Una
  respuesta mal formada falla; una cuenta pendiente de verificación no autentica.
- Listado y selección autorizada de negocios, rotación atómica de sesión y
  manifiesto comprobado contra el negocio, vertical y pack/version elegidos.
- Cancelación de lecturas anteriores, limpieza de stores privados y cachés
  separadas por usuario/empresa/negocio/tienda/permisos, incluido el borrador POS.
  El cambio de contexto y logout eliminan el namespace autenticado anterior;
  el carrito del comprador no se vuelca al carrito de un invitado posterior.
  Perder la sesión desmonta la vista privada y abre el acceso.
  El selector reutiliza la región principal del layout: una regresión E2E
  detectó dos landmarks `main` antes de la corrección y exige uno solo.
- Menú y guard comparten el registro local, las capacidades y permisos efectivos.
  Los features desconocidos no cargan rutas; producen telemetría estructurada.
  Los módulos operativos sin correspondencia confirmada permanecen ocultos en
  modo API; no se fabrican claves para habilitarlos.
- `/` abre el acceso o la aplicación; el storefront abre su propio catálogo.
  Empresa y negocio principal se crean juntos; negocio adicional y tienda
  tienen operaciones y rutas distintas.
  El asistente de tienda contiene únicamente tienda → productos → listo;
  no registra cuentas ni crea empresas. Logo, nombre, descripción y categorías
  del catálogo proceden de la tienda resuelta, con limpieza durante el cambio.
- Renderer local de formularios con contrato explícito v1, validación y fallback.
  El contexto y la vista previa del pack reutilizan el mismo componente en lectura
  hasta publicar el contrato con el proveedor; los campos de la preview están deshabilitados.
- Landing independiente con URL configurable, CTA de cuenta empresarial/login
  y sin transferencia de sesión entre dominios.

Las URLs retiradas (`/vendedor`, `/empresa`, `/admin`, `/logistica`,
`/facturacion` y sus descendientes) responden con la página 404. Los índices
de los workspaces actuales y de tienda pueden abrir su subruta predeterminada;
eso es navegación del producto, no un alias de una URL retirada.

## Validación reproducible

```powershell
npm ci
npm run typecheck
npm run lint
npm run lint:css
npm run rules:check
npm run test:engine
npm test -- --watch=false
npm run coverage:diff
npm run e2e
npm run build
```

`e2e` ejecuta las suites heredadas de producto y luego la nueva suite
`playwright.business.config.ts`, con cliente HTTP real y respuestas interceptadas
en el navegador. `e2e-api` no simula el cambio de negocio dentro de AuthStore.
Las capturas visuales versionadas son Linux; no se aceptan automáticamente
nuevas referencias Windows. Los umbrales de cobertura y bundle se conservan.

## Evidencia local de la entrega

| Verificación                                                  | Resultado                                                                                                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalación reproducible                                      | `npm ci` ejecutado; sin cambios en dependencias ni lockfile                                                                                 |
| Typecheck, ESLint, Stylelint, Prettier                        | Aprobados                                                                                                                                   |
| Reglas de arquitectura y gobierno                             | 46 pruebas aprobadas                                                                                                                        |
| Motor de reglas y comandos                                    | 80 pruebas aprobadas (incluye preview)                                                                                                      |
| Unitarias y componentes                                       | 381 archivos; 2.045 pruebas aprobadas                                                                                                       |
| Cobertura statements / branches / functions / lines           | 94,59% / 88,32% / 94,43% / 96,20%                                                                                                           |
| Base real `origin/main` (`412929a`)                           | 94,49% / 88,05% / 94,33% / 96,09%; ninguna métrica baja                                                                                     |
| Playwright Linux, sin actualizar snapshots durante aceptación | 71 pruebas de producto + 8 de negocio aprobadas                                                                                             |
| Manifiestos HTTP locales contra export OpenAPI aceptado       | 2 fixtures compatibles; no acredita el proveedor desplegado                                                                                 |
| Build y presupuesto                                           | Inicial 554,11 kB; inferior al aviso de 555 kB y error de 560 kB                                                                            |
| Auditoría npm                                                 | Cero vulnerabilidades; `npm audit --audit-level=high` aprobado                                                                              |
| Lighthouse                                                    | Umbrales aprobados; [reporte](https://storage.googleapis.com/lighthouse-infrastructure.appspot.com/reports/1796071634939-12015.report.html) |

Se revisaron las seis capturas Linux modificadas de header/footer: identidad de
la tienda en tema claro, oscuro y sin backdrop. Las capturas de tarjetas no cambiaron.
Los avisos Angular existentes sobre imports de plantilla y Leaflet no se ocultaron
ni se elevaron los presupuestos para aceptarlos.

La [preview de la landing](https://landing-dbc05--refactor-cta-mh00nc6n.web.app)
se publicó en su canal independiente y se comprobaron cuatro CTA y la navegación
de registro en navegador. El [PR de landing](https://github.com/xozan845-ctrl/landing-proeyect/pull/1)
está abierto. Su job de Actions no pudo iniciar por pagos/límite de gasto de la cuenta;
no falló una prueba ejecutada. Esto no constituye CI aprobada.

La creación del canal `refactor-core` en Firebase para
`kb-coleccion-internacional-ni` fue rechazada por falta de acceso al proyecto.
`firebase projects:list` solo acredita acceso a `landing-dbc05` con la cuenta
disponible. No se usó el proyecto de landing para alojar el Frontend ni se modificó
producción. El build del Frontend queda preparado; no hay preview remota del
Frontend verificada ni prueba Landing-preview → Frontend-preview.

El pipeline de PR conserva ahora el artefacto de Build y Lighthouse lo descarga
en vez de recompilar. El job de preview espera los gates y permite configurar
solo el runtime en su copia. Doce pruebas de herramientas y una comprobación con
el artefacto real verificaron que sus 180 archivos restantes conservan SHA-256.
La publicación requiere `FIREBASE_SERVICE_ACCOUNT` y `FRONTEND_PREVIEW_API_URL`,
ambos ausentes al revisar la configuración del repositorio. El workflow informa
**Preview NO publicada** cuando faltan; eso no es aceptación de despliegue.

## Límites de aceptación por fase

| Fase | Resultado del consumidor                                                     | Aceptación externa pendiente                                                          |
| ---- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 0    | Configuración v2, export y validación de fixtures                            | Gateway de stage y manifiesto desplegado por negocio; backend excluido                |
| 1    | Entrada Angular y storefront separados; CTA de landing comprobado en preview | Publicación de ambos productos y prueba de la pareja de previews                      |
| 2    | Modelos, puertos, adapters y validación runtime                              | Respuestas autorizadas de stage y schema detallado del listado de negocios            |
| 3    | Cambio de sesión y manifiesto con aislamiento                                | Sesión real con dos negocios de la misma empresa                                      |
| 4    | Registro local filtrado por features y permisos                              | Confirmación de permisos efectivos y capacidades de los módulos comerciales           |
| 5    | Renderer seguro y contrato local explícito en lectura                        | Publicación/acuerdo del schema de UI; no se inventan workflows de escritura           |
| 6    | Alta de empresa/principal y negocio adicional separados                      | Validación del alta real y sus permisos en stage                                      |
| 7    | Storefront con catálogo e identidad de su propia tienda                      | Comprobación de pertenencia privada conforme al contrato de sesión desplegado         |
| 8    | Cancelación, limpieza y namespaces; errores 401/403/capacidad separados      | Pruebas de RLS y denegación de operaciones en backend, fuera del alcance              |
| 9    | Pruebas locales y pipeline del consumidor                                    | CI del SHA final y aceptación autenticada de aislamiento en stage                     |
| 10   | Ramas/PR, build del Frontend y preview independiente de landing              | Acceso Firebase al proyecto Frontend, CI, aprobación y aceptación antes de producción |

La URL pública enviada por el usuario identifica el hosting del frontend;
no proporciona credenciales de prueba ni acredita un gateway de stage distinto.
Un 401 anónimo acredita rechazo sin sesión, no aceptación de los flujos.
La modificación del prefijo no certifica compatibilidad de los adapters
comerciales antiguos con el proveedor v2. No se reintenta v1 ante un fallo.
