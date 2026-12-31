# shared/ — Presentación reutilizable

Componentes, directivas y pipes **presentacionales** reutilizables. No contiene
estado de dominio ni reglas de negocio (`R-SH-1`); puede consumir `core/`, pero
nunca `features/`.

| Carpeta       | Contenido                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------- |
| `ui/`         | Componentes visuales: spinner, empty-state, skeleton, lightbox, cart-fly, media-background… |
| `directives/` | Directivas de comportamiento: scroll-reveal, focus-trap.                                    |
| `pipes/`      | Pipes de presentación, como el formateo de moneda.                                          |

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
