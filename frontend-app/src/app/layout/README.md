# layout/ — Chrome de la aplicación

Estructura visual persistente: header, footer y contenedores de navegación.
Puede consumir la API pública de un feature (`public-api.ts`/`public-ui.ts`),
pero no sus capas internas (`R-AR-2`).

| Carpeta   | Contenido                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `header/` | Cabecera pública: navegación principal, carrito, wishlist, tema y menú móvil.                              |
| `footer/` | Enlaces, información corporativa y redes; en storefront muestra identidad, políticas y redes de la tienda. |

## Reglas

El header público conserva su material `.glass-bar` y su altura al hacer scroll.
Delega el ocultamiento direccional en la directiva compartida
`HideOnScrollDirective` (`shared/directives/hide-on-scroll.directive.ts`), que
se oculta al desplazarse hacia abajo y reaparece al subir o al llegar al tope
(`scrollY <= 1`, tolerancia al redondeo y a cambios menores de 2 px). La
directiva mantiene el host montado, aplica `header-hidden` e `inert` y comparte
sus estilos y tokens `--motion-*` desde `src/styles.css`
(`R-AC-6`, `R-UX-7`). El header sigue siendo responsable de cerrar su menú móvil
y buscador cuando cambia la señal `hidden`, y de retirar el
backdrop. La misma directiva se usa en la barra móvil de `WorkspaceShell` y en
la cabecera de Scraper AI; su contrato completo está en
[`shared/README.md`](../shared/README.md#hideonscrolldirective-apphideonscroll).
El indicador de tema lee la clase `dark` que `main.ts` aplica antes del bootstrap,
sin volver a resolver la preferencia en el header (`R-UX-3`).

En `/login`, `/register` y `/crear-empresa`, `App` omite la cabecera y el pie de
página y mantiene el botón flotante de soporte. La condición usa la ruta exacta
tras las redirecciones, incluidos los accesos con parámetros. En las páginas
que la muestran, `App` monta `<app-header appHideOnScroll />` dentro de
`@defer (on immediate)` y reserva su altura mientras llega el componente.
La directiva como atributo permite cargarla junto con la cabecera y mantiene
el presupuesto del bundle inicial (`R-PF-1`).

Las rutas que montan `app-header` (recuperación de contraseña, planes, cuenta y
storefront) comparten el comportamiento de scroll de la directiva. Los
workspaces, Scraper AI e invitaciones excluyen la cabecera pública desde `App`.
Los workspaces y Scraper AI aplican la directiva a sus propias cabeceras.

- En `/tienda/:storeId` el header y el footer usan la identidad de la tienda
  activa (`ProductStore`): wordmark/logo, navegación editorial
  (Tienda/Catálogo/Favoritos), buscador con autocompletado en escritorio y
  búsqueda desplegable en móvil, redes y políticas, sin contacto ni newsletter
  de la plataforma. El toggle de tema se mantiene cuando el tema efectivo es el
  global (`defecto`) y se oculta si la tienda define un override propio. El
  soporte flotante de plataforma se omite en storefront desde `App`.
- Sin reglas de negocio ni acceso a red.
- No inyectar stores de feature si la información puede llegar por inputs
  (`R-AR-2`); cuando el chrome necesita estado global, usa la API pública.
