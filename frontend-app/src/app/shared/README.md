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
- `floating-support` presenta los canales de soporte. Puede anclarse dentro de
  la cabecera compacta o mostrarse como un botón flotante del sitio.
