# domains/session/ — Sesión y autorización

Dominio transversal de la sesión autenticada y las reglas de autorización por
workspace. No contiene páginas ni guards de Angular Router; la experiencia de
login/registro vive en `features/applications/auth`.

- `models/auth.model.ts`: usuario, roles y contratos de login/registro.
- `models/authorization.model.ts`: permisos, workspaces y `workspaceLanding`.
- `adapters/`: normalización de respuestas de identidad.
- `repositories/`: puerto `AUTH_REPOSITORY`.
- `services/`: implementación HTTP/mock.
- `state/`: `AuthStore` con sesión, refresh y persistencia.

La sesión v2 conserva `tenantId`, `businessId` y `storeId` como identificadores
distintos. El adapter rechaza usuarios sin identificador/correo/rol, tokens de
acceso ausentes, permisos mal formados y negocios sin empresa. Nunca fabrica
una identidad para completar una respuesta inválida. `GET /auth/me` también
desenvuelve el envelope antes de validar.

Los permisos efectivos son la única fuente de autorización de UI; una lista
ausente o vacía no se amplía por rol. Los datos de roles del modo mock viven en
fixtures cargados lazy. Al cerrar o perder sesión se vacían stores/cachés y la
aplicación abandona la vista privada. El logout usa el bearer capturado antes
de limpiar memoria para intentar revocar la sesión sin volver a instalarla.

Regla: los dominios consumen esta API pública directamente; no importan
`features/applications/auth`.
