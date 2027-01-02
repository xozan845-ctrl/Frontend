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
Se oculta al desplazarse hacia abajo y reaparece al desplazarse hacia arriba o al
llegar al tope (`scrollY <= 1`, con tolerancia al redondeo y a cambios menores de
2 px para evitar parpadeos). El estado oculto usa `visibility: hidden` e `inert`,
y cierra el menú móvil para retirar su backdrop. Los listeners declarados en
`host` se liberan con el ciclo de vida de Angular (`R-AR-10`, `R-AR-15`). La
cabecera se desliza y desvanece como una sola unidad con los tokens `--motion-*`;
con movimiento reducido se oculta de inmediato. El material Glass conserva sus
tokens (`R-AC-6`, `R-UX-7`).
El indicador de tema lee la clase `dark` que `main.ts` aplica antes del bootstrap,
sin volver a resolver la preferencia en el header (`R-UX-3`).

En `/login`, `/register` y `/crear-empresa`, `App` omite la cabecera y el pie de
página y mantiene el botón flotante de soporte. La condición usa la ruta exacta
tras las redirecciones, incluidos los accesos con parámetros. En las páginas
que la muestran, la cabecera se carga con `@defer (on immediate)` y se reserva
su altura mientras llega el componente.

El comportamiento al hacer scroll se comparte entre las rutas que montan `app-header`:
recuperación de contraseña, planes, cuenta y storefront. Los workspaces,
IA e invitaciones excluyen el chrome público desde `App`; sus cabeceras internas
no dependen de este componente.

- En `/tienda/:storeId` el header y el footer usan la identidad de la tienda
  activa (`ProductStore`): wordmark/logo, navegación editorial
  (Tienda/Catálogo/Favoritos), buscador con autocompletado en escritorio y
  búsqueda desplegable en móvil, redes y políticas, sin contacto ni newsletter
  de la plataforma. El toggle de tema se mantiene cuando el tema efectivo es el
  global (`defecto`) y se oculta si la tienda define un override propio. El
  soporte flotante de plataforma se omite en storefront desde `App`.
- Sin reglas de negocio ni acceso a red.
- El enlace a `/ia` se controla con `Header.showAiScraperLink`. Está desactivado
  en los menús públicos de escritorio y móvil, tanto en plataforma como en
  tienda. El acceso directo a `/ia` sigue disponible.
- No inyectar stores de feature si la información puede llegar por inputs
  (`R-AR-2`); cuando el chrome necesita estado global, usa la API pública.
