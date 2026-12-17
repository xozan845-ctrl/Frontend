# core/ — Infraestructura transversal

Contiene infraestructura sin UI ni reglas de negocio (`R-AR-13`). No importa
`features/` ni `shared/`.

| Carpeta      | Contenido                                                              |
| ------------ | ---------------------------------------------------------------------- |
| `config/`    | Configuración pública: API, moneda y flags.                            |
| `constants/` | Constantes de marca y datos corporativos.                              |
| `models/`    | Tipos genéricos: respuestas de API, errores, notificaciones, SEO.      |
| `services/`  | Servicios de aplicación sin UI: SEO, configuración de tienda y avisos. |

## Servicios principales

- `services/seo/` — título, meta, canonical, Open Graph/Twitter y JSON-LD;
  helpers `injectSeoPage`/`injectSeoCleanup` para el ciclo de vida (`R-UX-6`,
  `R-AR-15`).
- `services/store-config/` — configuración y datos de la tienda activa.
- `services/branding/` — favicon reactivo de la pestaña según la empresa o
  tienda activa; restaura el icono de la plataforma al salir del workspace.
- `services/notification.service.ts` — avisos de éxito, error e información.
- `services/code-generation/` — generadores puros de códigos/SKU/números desde
  el nombre y `bindAutoCode` para autocompletar formularios reactivos sin pisar
  la edición manual ni los registros existentes.
- `models/api-error.ts` — traducción de errores HTTP a mensajes de dominio y detección de `SUSCRIPCION_REQUERIDA`/402 para derivar al plan.

## Reglas

- Sin componentes ni plantillas.
- Sin lógica de un dominio concreto: eso vive en `features/<grupo>/<feature>/`.
- La configuración se consume por tokens (`R-AR-3`) y nunca se hardcodea
  (`R-AR-11`).
