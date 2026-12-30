# empresas/ — Gestión de empresas

Dominio del **tenant comercial** (Core Engine, `/api/v1/empresas`): alta de la
empresa, metadatos comerciales/fiscales, slug público, tipo de empresa,
modalidad logística, tiendas e invitaciones de vendedores.

| Capa            | Responsabilidad                                                          |
| --------------- | ------------------------------------------------------------------------ |
| `models/`       | `Company`, `CompanyProfileData`, `CompanySeller`, tiendas y payloads.    |
| `adapters/`     | Normalización de empresa, tiendas, vendedores e invitaciones (R-AR-4).   |
| `repositories/` | Puertos `COMPANY_REPOSITORY` y `COMPANY_INVITATION_REPOSITORY`.          |
| `services/`     | HTTP contra `/empresas` e invitaciones y traducción de errores (R-AR-9). |
| `state/`        | Empresa, inicio, portal consolidado, ventas, servicios e invitaciones.   |
| `pages/`        | Inicio, configuración, negocios, vendedores, invitación y tiendas.       |
| `components/`   | KPIs, gráficos SVG y piezas presentacionales del Inicio y el workspace.  |

## Metadatos de empresa

`CompanyService` usa el contrato público de identity-service:

- `POST /empresas` acepta `slug`, `negocio_nombre` (nombre del negocio
  principal; si falta usa el de la empresa), `tipo_empresa` (por defecto
  `comercial`) y los metadatos del perfil desde el alta. El onboarding
  `/crear-empresa` pide empresa, negocio principal y primera tienda en bloques
  separados; el formulario de configuración envía el tipo elegido.
- `PATCH /empresas/:id/perfil` actualiza razón social, RUC, contacto, ubicación,
  moneda, zona horaria, sector y `logo_objeto_id` (UUID de storage).
- `PATCH /empresas/:id/slug` cambia el identificador público; los slugs
  anteriores responden `301` hacia el actual.
- `PATCH /empresas/:id/tipo` clasifica la empresa como `comercial`,
  `logistica` o `plataforma` (ADR-27).
- `GET /empresas/:id` acepta UUID o slug actual/anterior.

### Logo

El logo no se sube a identity-service. Solo se aceptan **PNG, JPG o WebP** de
hasta 5 MB: storage-service rechaza SVG y otros tipos con `400`. Si el `PUT`
prefirmado falla, la empresa se conserva y la UI muestra el error para poder
agregar el logo después. `CompanyLogoStore` ejecuta el flujo de storage-service
y luego asocia el objeto confirmado:

1. `POST /storage/subidas` para obtener la URL prefirmada.
2. `PUT` del archivo a `url_subida`.
3. `POST /storage/objetos/{id}/confirmar`.
4. `PATCH /empresas/{id}/perfil` con `logo_objeto_id`.

La UI muestra `logo_url` de la empresa o, si falta, el fallback
`/storage/public/objetos/{id}`. La página de configuración provee el puerto de
storage en su propio scope para no arrastrar esa infraestructura al bundle
inicial.

### Branding de pestaña

`CompanyShell` carga la empresa activa y aplica su logo al favicon mediante
`BrandingService`; al salir restaura el icono de la plataforma. La página de
configuración también actualiza el título con el nombre de la empresa. El shell
del vendedor hace lo propio con la tienda (`logo_url` o `companyLogoUrl` como
fallback) en cuanto `VendorStoreStore` la carga.

La carga de imágenes usa el componente reutilizable
`shared/ui/image-dropzone`, que valida tipo/tamaño, admite arrastrar y soltar y
solo entrega el `File` al consumidor.

`company-settings` concentra la edición del perfil, la identidad pública y la
logística; el adapter tolera respuestas planas o con envelope `{ data }` y
`null` en los campos de logo.

## Negocios

`pages/company-businesses` lista los negocios de la empresa con
`GET /empresas/:id/negocios`, permite crear (`POST .../negocios`), renombrar
(`PATCH .../negocios/:id`), cambiar de contexto (`POST /auth/negocio-activo`) y
activar, suspender o archivar (`PATCH .../negocios/:id/estado`). El alta usa el
catálogo vertical → pack de `/packs`. `BusinessContextStore` es la fuente de
verdad del negocio activo y del selector del shell; los negocios archivados no
se ofrecen en el selector.

`pages/company-stores` lista las tiendas del negocio activo y crea nuevas con
`POST /vendedores/tienda`; el backend toma el `negocio_id` del JWT, por lo que
la tienda siempre pertenece al negocio activo.

## Personal

`pages/company-personal` concentra el equipo, los roles, los puestos y las
invitaciones. Consume `/empresas/:id/roles`,
`/puestos`, `/asignaciones-personal` y `/invitaciones/personal`; roles, puestos,
asignaciones e invitaciones permiten alta, edición y baja/revocación. El rol
base **Empresario** y la propia asignación del usuario quedan protegidos frente
a edición o borrado para evitar que la empresa pierda a su último propietario.
Las invitaciones no llevan porcentaje de participación: asignan rol, tienda y
puesto. El modelo económico se resuelve con el margen de reventa, la comisión
de plataforma del 12 % sobre ese margen y la participación empresarial
automática por oferta (7–35 % según rotación; editable como override en
`/app/tienda/productos`). El enlace de incorporación se acepta en la ruta pública
`/incorporacion/:token` (`GET/POST /incorporaciones/:token`). Las invitaciones
permiten elegir canal **correo** o **WhatsApp**; con WhatsApp se comparte un
mensaje con el enlace personalizado por `wa.me` y los orígenes loopback del
backend se normalizan al frontend público. La pantalla pública de incorporación
muestra empresa, rol, correo, vigencia y pasos de activación; el mensaje de
WhatsApp resume esos datos sin emojis (para evitar caracteres corruptos) y la
vista previa de `/incorporacion/**` usa una tarjeta Open Graph propia de
invitación de equipo. El módulo del sidebar es `company.personal` con permiso
`company:manage-personal`; el store y el servicio se proveen en la ruta lazy.

La pestaña **Equipo** permite crear asignaciones adicionales para miembros
activos (`POST /asignaciones-personal`), suspender/reactivar, transferir entre
negocios (`POST /personal/:usuarioId/transferir`), buscar y consultar el
historial de asignaciones finalizadas. Los puestos exponen `metadata` JSON y el
nombre de la tienda; las invitaciones muestran persona, rol, tienda, puesto,
alcance, canal, tipo y estado, con filtros, reenvío de enlace renovado
(`POST .../invitaciones/personal/:id/reenviar`) y aviso cuando el correo no pudo
confirmarse. El enlace de incorporación se acepta en la ruta pública
`/incorporacion/:token` (`GET/POST /incorporaciones/:token`); una cuenta
existente puede iniciar sesión con retorno a la invitación y aceptarla con
`POST /incorporaciones/:token/aceptar-existente`. Las invitaciones permiten
elegir canal **correo** o **WhatsApp**; con WhatsApp se comparte un mensaje con
el enlace personalizado por `wa.me` y los orígenes loopback del backend se
normalizan al frontend público. La pantalla pública de incorporación muestra
empresa, rol, correo, vigencia y pasos de activación; el mensaje de WhatsApp
resume esos datos sin emojis (para evitar caracteres corruptos) y la vista
previa de `/incorporacion/**` usa una tarjeta Open Graph propia de invitación
de equipo. El módulo del sidebar es `company.personal` con permiso
`company:manage-personal`; el store y el servicio se proveen en la ruta lazy.

## Workspace y acceso del personal

`companyGuard` y `workspaceLanding` permiten entrar al workspace de empresa al
personal con `tenantId`, `negocioId` y `rolEmpresaId` o permisos delegados en el
JWT. `hasPermission` traduce las acciones del backend (`catalogo.leer`,
`ordenes.leer`, `personal.gestionar`, etc.) a los módulos de navegación; el
backend sigue validando la acción fina. El sidebar agrupa los módulos por
alcance **Empresa** y **Negocio**. En `/app/empresa/inicio`, `company-dashboard`
muestra el resumen global de la empresa (ADR-96): KPIs comerciales/financieros,
gráficos para entender ayer, hoy y mañana —serie temporal de ventas con
proyección estimada a 7 días, evolución histórica por periodo, dona de
participación por negocio, medidor de cobro del periodo y barras de
gastos/estados/retención—, inventario, logística, equipo, alertas y accesos
rápidos. Las series rellenan con ceros los días sin ventas para no ocultar el
gráfico cuando el periodo es corto o no hay movimientos. Consume
`/analytics/empresa/inicio`, `/orders/empresa/resumen?formato=inicio` y los
repositorios de finanzas/inventario/envíos/liquidaciones con degradación
parcial; `CompanyHomeStore` y `COMPANY_HOME_REPOSITORY` se proveen en la ruta
lazy (`pages/company-dashboard/company-dashboard.routes.ts`). El menú lateral
reúne los módulos habilitados por sesión y las páginas se abren en el área de
trabajo. La configuración de la empresa vive en `/app/empresa/configuracion`.

## Decisión

La página y los modales de **Ventas** se componen en
`features/modules/shared/sales` (ADR-63); el catálogo administrable de productos,
servicios y materia prima se compone en `features/modules/company/catalog` (ADR-65),
Compras en `features/modules/company/purchases` (ADR-66), Gastos en
`features/modules/company/expenses` (ADR-72) y Caja en `features/modules/company/finance`
(ADR-73). Cuentas por pagar
en `features/modules/shared/payables` (ADR-67), Bancos en `features/modules/shared/banks`
(ADR-68), Códigos de barras en `features/modules/shared/barcodes` (ADR-69), Créditos
en `features/modules/shared/credits` (ADR-70) y Reportes en
`features/modules/shared/reports` (ADR-71). El catálogo administrable vive en
`features/domains/company-catalog` y el catálogo maestro en
`features/domains/catalog` (ADR-76). Las ventas y el portal de tiendas viven en
`features/domains/company-sales` (ADR-77). Impuestos vive en
`applications/company/pages/company-taxes` y consume
`/finanzas/jurisdicciones` y `/finanzas/declaraciones`. Contabilidad vive en
`applications/company/pages/company-accounting` y consume `/finanzas/cuentas`,
`/finanzas/asientos`, `/finanzas/libro-mayor`, `/finanzas/tablero` y
`/finanzas/proyecciones`. Analítica y liquidaciones viven en
`applications/company/pages/company-analytics` y consumen
`/analytics/empresa*` y `/empresarios/me/*`. Este feature conserva empresa,
invitaciones, reportes, logística y la composición visual de su workspace.
Los KPIs globales de `/finanzas/tablero` y `/finanzas/proyecciones` quedaron
reservados a administradores en backend (ADR-0067); la UI de Contabilidad debe
tratar su ausencia como no disponible.

La empresa es el tenant fiscal; la operación vive en `identity.negocios`
(ADR-0021). La UI de negocios y personal está en migración por fases: esta
sección conserva el flujo legacy de invitaciones de vendedor, que asigna una
tienda. El modelo nuevo de personal usa roles,
puestos, asignaciones e invitaciones por negocio/tienda y se gestionará en el
módulo Personal. Crear la empresa cambia el `tenant_id`/rol del usuario en el
backend, así que el store **renueva la sesión** después del alta para que el JWT
lleve el tenant (ADR-27). El empresario genera invitaciones desde
`/app/empresa/vendedores`; el backend devuelve una URL corta de un solo uso
(`/i/<token>`) y el invitado completa su cuenta en una landing de bienvenida.
El enlace histórico `/registro/vendedor?token=...` sigue funcionando.
