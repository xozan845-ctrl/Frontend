# shared/ — Presentación reutilizable

Componentes, directivas y pipes **presentacionales** reutilizables. No contiene
estado de dominio ni reglas de negocio (`R-SH-1`); puede consumir `core/`, pero
nunca `features/`.

| Carpeta       | Contenido                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------- |
| `ui/`         | Componentes visuales: spinner, empty-state, skeleton, lightbox, cart-fly, media-background…  |
| `directives/` | Directivas de comportamiento: scroll-reveal, focus-trap, hide-on-scroll (`appHideOnScroll`). |
| `pipes/`      | Pipes de presentación, como el formateo de moneda.                                           |

## Reglas

- Un elemento entra en `shared/` cuando tiene **≥ 2 consumidores reales**
  (`R-SH-3`).
- Los componentes se comunican por `input()`/`output()`; no inyectan stores de
  dominio (`R-SO-8`).
- Sin lógica de negocio ni acceso a red.
- `floating-support` presenta los canales de contacto desde un botón flotante.
  Se puede cerrar con Escape y devuelve el foco al botón.

Las pantallas de acceso y creación de empresa comparten la configuración local
`QUANTUM_ACCESS_BACKGROUND`, que apunta a `public/videos/quantum-background.mp4`.
El onboarding usa `QUANTUM_ONBOARDING_BACKGROUND`, la misma fuente con un velo
más ligero (10 %) para que el video destaque tras las tarjetas opacas.
`MediaBackgroundComponent` reproduce el vídeo silenciado y en bucle; ante un
error de carga o la preferencia de movimiento reducido conserva su degradado de
respaldo. Este recurso de marca no depende del fondo configurable del backend.

## HideOnScrollDirective (`appHideOnScroll`)

Directiva standalone, sin conceptos de dominio, que oculta su elemento host al
hacer scroll hacia abajo y lo muestra al subir o volver al tope (`R-UX-2`,
`R-AC-6`, `R-SH-3`). Se extrajo del header público para compartirla entre el
header, la barra móvil de `WorkspaceShellComponent` y la barra de
`AiScraperShellComponent`.

### Uso

```html
<!-- App monta la cabecera pública y su directiva dentro de @defer -->
<app-header appHideOnScroll />

<!-- Barra móvil del workspace: se suspende mientras el drawer está abierto -->
<div appHideOnScroll [appHideOnScrollSuspended]="open()" class="glass-bar sticky top-0">…</div>

<!-- Cabecera de Scraper AI -->
<header appHideOnScroll class="glass-bar sticky top-0">…</header>
```

| API                        | Tipo                       | Comportamiento                                                                                                                                                     |
| -------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `appHideOnScroll`          | `input<boolean>` = `true`  | Habilita o desactiva el ocultamiento. Al desactivar se muestra el host y se reinicia la referencia de dirección.                                                   |
| `appHideOnScrollSuspended` | `input<boolean>` = `false` | Suspende temporalmente el ocultamiento y fuerza visible el host (p. ej. sidebar/drawer móvil abierto). Al cerrarse reinicia la referencia sin saltos.              |
| `hiddenChange`             | `output<boolean>`          | Emite solo cuando cambia el estado efectivo de visibilidad.                                                                                                        |
| `hidden`                   | `Signal<boolean>`          | Estado efectivo de ocultamiento, reactivo para el componente del mismo elemento.                                                                                   |
| `reset()`                  | método                     | Muestra el host y reinicia la última posición. Se invoca automáticamente al completar una navegación (`NavigationEnd`).                                            |
| `scroll()`                 | método                     | Evalúa la posición actual; el listener de `window` ya lo invoca. Útil para pruebas o consumidores que necesiten reevaluar tras un cambio programático de posición. |

### Responsabilidades y comportamiento

- Umbrales: tope `scrollY <= 1` (tolera el redondeo del navegador) y delta
  mínimo de `2 px` para cambiar de dirección y evitar parpadeos.
- Mantiene el host montado en el DOM. Oculta con la clase `header-hidden`
  (`transform: translateY(-100%)`, `opacity: 0`, `visibility: hidden`,
  `pointer-events: none`) y `inert` para retirarlo del orden de tabulación y de
  la captura de clics.
- Los estilos de ocultamiento y la transición con `--motion-duration-md` /
  `--motion-ease-standard` viven una sola vez en `src/styles.css` (`R-UX-7`).
  No se redefine `.glass-bar` ni se usa `!important`, `display: none` ni `@if`.
- `prefers-reduced-motion: reduce` elimina la transición (`R-AC-6`); en
  impresión se muestra el host para no perder contenido (`@media print`).
- Mantiene visible el host si contiene un control con foco visible
  (por ejemplo, al navegar con teclado). El foco de un botón tras un clic
  permite que la barra se oculte al bajar. Con el menú lateral abierto, la
  suspensión mantiene visibles los controles de la cabecera.
- Solo escucha el scroll de `window` con `{ passive: true }`; ignora el scroll
  de modales, listas internas o paneles con su propio `overflow`. Registrar y
  liberar el listener usa `DestroyRef` (`R-AR-10`), sin hooks de ciclo de vida
  (`R-AR-15`).
- No fija `z-index` ni posición: el consumidor conserva su `sticky top-0` y su
  apilamiento.
- Para anclas bajo una cabecera sticky, `src/styles.css` expone
  `.scroll-mt-sticky-header`, que suma `1.5rem` a la variable
  `--workspace-sticky-header-height`. `WorkspaceShellComponent` mide la altura
  real de su barra con `ResizeObserver`/`resize` y la publica en su raíz;
  `#pedidos-recientes` y `#facturas-recientes` usan esa clase para que el
  destino no quede cubierto si la cabecera reaparece.

### Cuándo usar y cuándo no

- **Usar** en chrome sticky superior cuyo scroll pertenece a la ventana: header
  público, barra móvil de workspaces y cabecera de Scraper AI.
- **No usar** en sidebars fijos/sticky, paneles laterales sticky, galerías,
  footers sticky de modales, controles flotantes, toasts o modales: tienen su
  propio ciclo de scroll o deben permanecer siempre visibles.
- **No usar** en contenedores que envuelven `router-outlet`, `main` o el
  sidebar, ni en listas con scroll interno (la directiva solo reacciona al
  scroll de la ventana).
- Si un consumidor añade overlays al chrome (menú móvil, buscador), el cierre
  al ocultarse sigue siendo responsabilidad del consumidor mediante
  `hiddenChange`/`hidden`.

### Accesibilidad y rendimiento

- `inert` se aplica y retira con el estado oculto; el foco existente se
  conserva, los controles enfocados no se cubren y el drawer abierto suspende el
  ocultamiento.
- Solo se animan `opacity`, `transform` y `visibility`; no hay listeners
  duplicados ni fugas (`DestroyRef`), no se lee layout en cada evento de scroll
  y los signals evitan actualizaciones/emisiones redundantes.
- En integraciones futuras, reutilizarla en cualquier chrome sticky superior
  nuevo; si necesita compensación de anclas, reutilizar
  `.scroll-mt-sticky-header` y publicar la altura real en
  `--workspace-sticky-header-height` desde el shell contenedor. Si el nuevo
  chrome tiene overlays propios, escuchar `hiddenChange` o `hidden` para
  cerrarlos.
