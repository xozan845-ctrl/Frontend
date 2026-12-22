# domains/storefront/ — Productos, carrito y wishlist

Dominio compartido del storefront: catálogo público, detalle, carrito híbrido,
favoritos y reseñas. Las experiencias `applications/shop`,
`applications/cart` y `applications/wishlist` consumen su API pública.

- `models/`: producto, tienda (identidad, contacto/ubicación, tema, plantilla, secciones, políticas, redes, SEO), reseña, carrito y DTOs.
- `adapters/`: normalización de productos, carrito y tienda pública completa (`background`, `background_movil`, tema, contenido y contacto).
- `constants/`: categorías, `DEFAULT_STORE_THEME`, secciones por plantilla, iconos sociales, fuentes y validadores de URL/hex.
- `repositories/`: puertos `PRODUCT_REPOSITORY`, `CART_REPOSITORY` y `REVIEW_REPOSITORY`.
- `services/`: implementaciones HTTP.
- `state/`: `ProductStore`, `CartStore`, `WishlistStore` y `ReviewsStore` (reseñas públicas y alta del comprador vía `GET /tienda/items/:id/resenas` y `POST /comprador/resenas`).
- `ProductStore` deriva tema, plantilla, secciones visibles, hero, anuncio, políticas, redes, contacto y WhatsApp con fallbacks para tiendas mínimas.

Este dominio rompe el ciclo histórico entre productos, carrito y wishlist.
