# 03 — Experiencia y diseño

Aplica a: estados de la interfaz, adaptación responsive, tema, tokens de diseño
y metadatos.

| ID     | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-UX-1 | **Estados explícitos**: toda vista que depende de datos remotos define sus estados de **carga** (`skeleton`/`spinner`), **error** (mensaje + reintento) y **vacío** (`empty-state`). Prohibido mostrar una vista en blanco mientras carga o falla.                                                                                                                                                                                                                                                                  |
| R-UX-2 | **Responsive mobile-first**: el diseño se construye con breakpoints de Tailwind de menor a mayor; sin scroll horizontal en móvil.                                                                                                                                                                                                                                                                                                                                                                                   |
| R-UX-3 | **Tema claro/oscuro**: el tema se controla con la clase `dark` en `<html>`, persiste en `localStorage` y se aplica antes del bootstrap (`main.ts`) para evitar FOUC.                                                                                                                                                                                                                                                                                                                                                |
| R-UX-4 | **Mensajes en español y sin jerga técnica**: los textos al usuario no exponen códigos de error, nombres de campo del backend ni stack traces.                                                                                                                                                                                                                                                                                                                                                                       |
| R-UX-5 | **Tokens de diseño**: colores (`surface`, `accent`), tipografías y animaciones se declaran en `tailwind.config.js`. Prohibido introducir colores arbitrarios fuera de la paleta sin justificación en el PR.                                                                                                                                                                                                                                                                                                         |
| R-UX-6 | **SEO y metadatos**: cada página actualiza título y meta descripción con `SeoService` y se restauran al salir; el detalle de producto define además `og:title`/`og:description`/`og:type`.                                                                                                                                                                                                                                                                                                                          |
| R-UX-7 | **Sistema visual Glass centralizado**: los tokens `--glass-*`, las utilidades `.glass*` y los primitivos `.card`, `.btn-*`, `.input`, `.badge`, `.alert-*` e `.icon-btn` se definen únicamente en `src/styles.css`, junto con los fondos ambientales y el fallback `@supports not (backdrop-filter: ...)`. Prohibido redefinir tokens/utilidades Glass, duplicar primitivos o usar `backdrop-filter` con valores crudos fuera de `styles.css`.                                                                      |
| R-UX-8 | **Adopción del sistema Glass**: toda superficie principal (tarjeta, panel, modal, drawer, tabla, sidebar, header/footer, input, botón, badge o alerta) usa `.glass*` o un primitivo global. Prohibidos los fondos crudos (`bg-white`, `bg-slate-50/100`, `bg-surface-*`, `bg-accent-50`, `bg-red-50`, etc.) en superficies. La suite `visual-adoption-guards` mantiene un ratchet: las áreas de `GLASS_ADOPTION_ADOPTED` no pueden regresar y el backlog pendiente (`GLASS_ADOPTION_PENDING_MAX`) solo puede bajar. |

## Sistema visual Glass (R-UX-7)

`src/styles.css` es la única fuente de verdad:

- Tokens `--glass-*` en `:root` y `.dark` (paridad derivada).
- Toda ventana flotante usa el fondo sólido `--glass-bg-floating` de su tema.
  La regla se aplica a `dialog`, `[popover]`, los roles `dialog`, `alertdialog`,
  `menu`, `listbox`, `tooltip` y los paneles `.glass-drawer`. Para otras ventanas,
  aplica `.glass-floating` al panel. La capa exterior puede ser translúcida.
- Controles nativos: `:root`/`.dark` fijan `color-scheme` y las opciones de
  `<select>`/`<optgroup>` usan `--glass-bg-floating` y `--glass-text` para
  conservar contraste AA en ambos temas. Prohibido redefinir colores de
  `option` desde el CSS de un componente.
- Utilidades `.glass`, `.glass-strong`, `.glass-subtle`, `.glass-hover`,
  `.glass-card`, `.glass-bar`, `.glass-footer` y `.glass-dashed`.
- Primitivos `.card`, `.btn`, `.input`, `.badge`, `.alert` e `.icon-btn`.
- Fondos ambientales `app-page-bg`/`app-shell-bg` y fallback
  `@supports not (backdrop-filter: ...)`.

### Refresco visual editorial (guía de colecciones)

- **Paleta y tipografía** (`R-UX-5`): tokens `ink` (`#101114`), `paper`,
  `canvas` (`#f3f5f7`), `line` (`#dfe3e8`), `muted` (`#56606f`) y `soft`,
  escalas `slate`/`surface`/`accent` con azul eléctrico `#0055ff`, y familias
  Outfit (títulos), Plus Jakarta Sans (cuerpo), Anton (display de campaña) y
  Playfair Display (editorial). Los valores se declaran en `tailwind.config.js`.
- **Formas y primitivos**: radios 6/10/12/16/18 px y sombras contenidas; `.btn`
  es píldora y se añaden `.btn-dark` y `.badge-accent` como variantes en
  `src/styles.css`. `.btn-primary` conserva el azul de marca en ambos temas para
  mantener contraste AA con texto blanco. El fallback sin `backdrop-filter` y los
  `--glass-*` siguen siendo la única fuente de verdad (`R-UX-7`).
- **Storefront**: header editorial de tienda con
  Tienda/Catálogo/Favoritos, buscador en escritorio y búsqueda desplegable en
  móvil; hero a sangre con el fondo multimedia real de la tienda dentro del hero
  (`app-media-background`), titular Anton, puntos de compra y ficha flotante del
  producto destacado; tarjetas con badge `Nuevo`; la plantilla `boutique`
  (Casa Lino) aplica Playfair Display, fondo cálido y radios pequeños, y el modo
  oscuro respeta la preferencia global (`R-UX-3`). `store-settings` ofrece los
  preajustes `Cota` y `Casa Lino` de la guía.
- **Onboarding (`/crear-empresa`)**: escenario centrado vertical y
  horizontalmente con rail de marca (pasos + ventajas) y tarjeta de formulario
  (`21rem + 34rem`, ampliada a `42rem` en los pasos con más campos), de modo que
  el video de fondo enmarca el bloque sin huecos muertos. El video usa
  `QUANTUM_ONBOARDING_BACKGROUND` (velo 10 %), sin desenfoque ni scrim plano;
  solo una viñeta lateral/top-bottom suave, mientras las tarjetas opacas
  (`--glass-bg-floating`) conservan el contraste AA.
- **Regresión visual**: `e2e/surfaces.visual.spec.ts` cubre login claro/oscuro,
  hero con multimedia, catálogo, planes, analítica de empresa, ajustes de
  tienda y creación de empresa; `glass.visual.spec.ts` y
  `glass-ai.visual.spec.ts` mantienen las capturas del sistema Glass.

La suite `visual-guards` (`scripts/rules/ui/visual.test.mjs`) verifica:

1. Tokens, utilidades y primitivos.
2. Paridad de tokens claro/oscuro.
3. Fallback derivado de todos los selectores con `backdrop-filter`.
4. Ausencia de reimplementaciones en CSS, `@apply`, `style` inline,
   SCSS/SASS/LESS y plantillas.
5. Shells de página con fondo ambiental.
6. Stylelint (`glass/no-raw-glass`) cableado en CI.
7. Regresión visual Playwright en claro, oscuro y fallback sin `backdrop-filter`.

**Cobertura:** `GLASS_MIN_COVERAGE = 100` en `scripts/config/project.mjs`. La
cobertura se calcula sobre hallazgos reales: cada requisito debe estar cubierto
por un check y sin incumplimientos.

**Excepciones permitidas (allowlist):**

- `overlay-scrim` — scrims de modales: `fixed|absolute inset-0` sin fondo claro.
- `low-opacity` — controles de baja opacidad: `bg-white/5`, `bg-white/10`,
  `bg-white/20`.
- `dark-label` — etiquetas sobre imagen: `bg-black/*` + `text-white`.
- Controles con estado dinámico que alternan el fondo por binding
  (`[class.bg-*]`); si añaden un fondo claro estático, deben usar el sistema.

Cualquier otra superficie de cristal debe usar `.glass*` o un primitivo.

## Tokens y plantillas del storefront (`R-UX-3`, `R-UX-7`)

El storefront público (`/tienda/:storeId`) aplica su personalización mediante
tokens propios bajo `html[data-storefront-mode]` y `.storefront-shell` en
`src/styles.css`:

- `--tienda-color-primario`, `--tienda-color-secundario`, `--tienda-color-acento`,
  `--tienda-color-fondo`, `--tienda-color-texto`, `--tienda-fuente`,
  `--tienda-radio-bordes` y `--tienda-modo`.
- Las plantillas `clasica`, `minimal`, `boutique` y `mercado` ajustan el hero,
  la rejilla de productos y la separación de secciones mediante atributos
  `data-plantilla` y clases del shell, sin duplicar primitivos Glass.
- Estos tokens son específicos del storefront: no redefinen los tokens
  `--glass-*` ni los primitivos globales, y solo se aplican mientras el shell
  del storefront está activo. Al salir se limpian el atributo y las variables.
- El modo oscuro del shell impone el tema efectivo cuando existe un override
  explícito de personalización (`personalizationOrigin.tema` es `tienda`,
  `empresa` o `plataforma`); con el tema por defecto (`defecto`) se respeta la
  preferencia global del usuario (`R-UX-3`).

## Adopción del sistema Glass (R-UX-8)

Una **superficie principal** es un contenedor con fondo visible: tarjetas,
paneles, modales, drawers, tablas, sidebars, headers/footers, inputs, botones,
badges y alertas. Debe declarar `.glass*` o un primitivo global (`.card`,
`.btn-*`, `.input`, `.badge-*`, `.alert-*` o `.icon-btn`).

Los **controles de acción** (`<button>` y `<a>` con texto) tampoco pueden usar
rellenos primarios crudos (`bg-accent-500/600`, `bg-blue-500/600`,
`bg-emerald-500/600`, `bg-red-500/600`): deben usar `.btn-*` o `.icon-btn`. Las
acciones de componentes compartidos (`shared/ui`) se validan también en sus
clases dinámicas, para que un `Comprar`/`Seguir comprando` no vuelva a un fondo
azul a mano.

No se consideran superficies principales:

- Scrims y overlays: `fixed|absolute inset-0` con fondos oscuros.
- Controles de baja opacidad: `bg-white/5`, `bg-white/10`, `bg-white/20`.
- Etiquetas sobre imagen: `bg-black/*` + `text-white`.
- Tracks de progreso y visualizaciones de datos: no son contenedores de contenido.
- Separadores de 1px: `h-px` / `w-px`.
- Estados semánticos que ya usan `.alert-*` o `.badge-*`.
- Controles de estado (`role="tab|option|switch"`, `aria-pressed`) cuyo relleno
  representa la selección, no una CTA primaria.

La suite `visual-adoption-guards` (`scripts/rules/ui/adoption.test.mjs`) aplica
un ratchet:

1. Las raíces de `GLASS_ADOPTION_ADOPTED` (`scripts/config/project.mjs`) no
   pueden volver a usar fondos crudos.
2. El backlog fuera de esas raíces se mide y no puede superar
   `GLASS_ADOPTION_PENDING_MAX`; cada PR que migra un área baja el techo.
3. Al terminar la migración, `GLASS_ADOPTION_ADOPTED` cubre todo `src/app` y el
   techo es 0.

El estado vivo del ratchet (raíces adoptadas y techo) se consulta en
`GLASS_ADOPTION_ADOPTED` y `GLASS_ADOPTION_PENDING_MAX`.

**Bitácora de migración:** 2026-11-05 — `layout/header`, `layout/footer`,
`modules/shared/barcodes`, `modules/shared/credits`, `modules/shared/reports`, `admin`, `storage`,
`shared/orders`, `auth`, `plans`, `stores`, `home`, `ai-scraper`, `wishlist`,
`shared/pipes`, `shared/ui`, `modules/company/expenses`, `vendor`, `modules/shared/clients`,
`billing`, `cart`, `empresas`, `logistica`, `finance`,
`sales`, `purchases`, `catalog`, `products`, `account`, `banks` y `payables`.
Ratchet cerrado: **36 raíces adoptadas y backlog 0**.

## Biblioteca de animaciones compartida (`R-UX-5`, `R-AC-6`)

`src/styles/animations/` centraliza el movimiento reutilizable:

- `tokens.css` — tokens `--motion-*` (duración, retraso, distancia y easing).
- `keyframes.css` — secuencias compartidas `app-motion-*`.
- `utilities.css` — clases `motion-*` que se aplican en las plantillas.
- `reduced-motion.css` — adaptación a `prefers-reduced-motion: reduce`.
- `index.css` — entrada única, importada desde `src/styles.css`.

Reglas de convivencia:

- Las animaciones de Tailwind (`animate-fade-in`, `animate-slide-up`, …) siguen
  declaradas en `tailwind.config.js` (`R-UX-5`); la biblioteca no las duplica ni
  las reemplaza.
- Las clases `motion-*` son explícitas: no hay animaciones automáticas ni bucles
  por defecto. Los efectos de entrada/salida se aplican por clase o con
  `animate.enter`/`animate.leave`; `appScrollReveal` sigue siendo el mecanismo
  de entrada en viewport.
- Un elemento usa un solo efecto de entrada/salida; duración, retraso y pausa se
  combinan como modificadores.
- `motion-running` tiene prioridad sobre `motion-pause` y sobre la pausa por
  hover: permite reanudar sin retirar el cursor; al quitar `motion-running`,
  vuelve la pausa.
- `prefers-reduced-motion: reduce` reduce las duraciones a `0.01ms`, anula
  desplazamiento/escala y desactiva `motion-hover-lift`; además fuerza
  `animation-play-state: running` en los efectos de entrada/salida para que
  `motion-pause` no deje contenido transparente. Las salidas completan y siguen
  emitiendo `animationend` (`R-AC-6`).
- La biblioteca no define tokens ni primitivos Glass: `src/styles.css` sigue
  siendo su única fuente (`R-UX-7`).

El catálogo completo y los ejemplos viven en
[`src/styles/animations/README.md`](../../../src/styles/animations/README.md).

### Cabeceras que responden al scroll

La directiva `appHideOnScroll` aplica `.hide-on-scroll` y controla
`.header-hidden` e `inert`. Los estilos compartidos de `src/styles.css` usan
los tokens `--motion-duration-md` y `--motion-ease-standard` para deslizar la
barra al bajar y mostrarla al subir. El estado oculto conserva el espacio de la
barra en el documento y retira sus controles de la tabulación. Con movimiento
reducido, el cambio de estado es inmediato.

En los paneles, `.scroll-mt-sticky-header` suma la altura medida de la barra
móvil al margen de los destinos de scroll. Úsala en destinos como Pedidos
recientes y Facturas recientes para que queden visibles cuando reaparezca la
cabecera. Las demás cabeceras Glass conservan sus estilos de superficie.

## Notas

- `R-UX-1` está implementado en `products` (`skeleton-loader`, `empty-state`) y
  debe replicarse en toda vista nueva que consuma API.
- La app incluye aviso PWA reutilizable (`app-pwa-notice`), manifiesto y
  service worker real, cumpliendo `R-UX-6`. El prompt de instalación se captura
  en `public/pwa-install-capture.js` antes de Angular y las actualizaciones se
  anuncian con `SwUpdate`. La versión y las novedades salen de
  `public/version.json`, generado desde `package.json` y los commits; no se
  edita el aviso a mano.
- El sistema Glass se documenta también en
  [`src/app/README.md`](../../../src/app/README.md#sistema-visual-glass).
