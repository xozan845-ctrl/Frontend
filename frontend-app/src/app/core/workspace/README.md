# core/workspace/ — Registro de módulos y navegación

Registro único de los módulos del workspace y de su visibilidad por sesión.
No contiene lógica de negocio ni componentes de UI.

| Unidad       | Responsabilidad                                                        |
| ------------ | ---------------------------------------------------------------------- |
| `models/`    | `CapabilityModule`, secciones, estado y `WorkspaceScope`.              |
| `constants/` | `CAPABILITY_MODULES`, etiquetas de sección y agrupación por workspace. |

## Cómo funciona

1. Cada módulo declara `workspace`, `permission` y `section`.
2. El shell inyecta `AuthStore` y construye los grupos con
   `capabilityModuleGroups(workspace, canView)`.
3. `canView` comprueba `canEnterWorkspace(...)` + `hasPermission(...)`.
4. El sidebar solo pinta los grupos recibidos; no conoce roles ni rutas
   hardcodeadas.
5. `moduleGuard(id)` en `features/applications/auth` resuelve el acceso a la ruta con el
   mismo registro (importado de forma lazy).

## Ámbito de sesiones de tienda

Las sesiones delegadas que traen storeId no entran al workspace de empresa por el fallback genérico de permisos de empresa. Para entrar a tienda necesitan tenantId, storeId y un rol operativo de tienda o rolEmpresaId junto con permisos declarados. Los roles fijos de propietario de empresa mantienen su destino de empresa. workspaceLanding prioriza la tienda antes del fallback delegado y BACKEND_PERMISSION_MAP traduce los permisos del sidebar a las capacidades del API (ordenes.*, catalogo.escribir, tiendas.ofertas.gestionar, finanzas.leer). El backend sigue siendo la autoridad de acceso a los datos.

## Añadir un módulo

- Añadir la entrada a `CAPABILITY_MODULES` con `id`, metadatos, `workspace`,
  `permission` y `status`.
- Añadir el permiso a `Permission` y a los roles que correspondan en
  `features/domains/session/models/authorization.model.ts`.
- Proteger la ruta con `moduleGuard('id')`.
- Los módulos con `status: 'soon'` se muestran deshabilitados con el badge
  «Pronto» en el sidebar y no abren enlace; `companyDashboardGroups` también los
  excluye del inicio. El estado es solo de navegación: `moduleGuard` sigue
  resolviendo permiso y capacidad, así que una ruta con pantalla real puede
  seguir disponible por URL directa. Las secciones sin pantalla usan
  `ComingSoonComponent` («En construcción»).
- Estado actual de `soon`: en empresa, Salarios, Facturación, Contabilidad,
  Impuestos, Cuentas por pagar, Códigos de barras, Liquidaciones, Notificaciones
  y Ayuda y soporte; en tienda, Facturación, Cuentas por pagar, Códigos de
  barras, Liquidaciones y Ayuda y soporte.

La autorización real sigue en el backend/RLS: ocultar un módulo en la UI es
UX, no una frontera de seguridad.
