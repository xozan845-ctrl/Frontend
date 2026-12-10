# domains/storefront/ — Productos, carrito y wishlist

Dominio compartido del storefront: catálogo público, detalle, carrito híbrido,
favoritos y reseñas. Las experiencias `applications/shop`,
`applications/cart` y `applications/wishlist` consumen su API pública.

- `models/`: producto, tienda, reseña, carrito y DTOs.
- `adapters/`: normalización de productos y carrito.
- `repositories/`: puertos `PRODUCT_REPOSITORY`, `CART_REPOSITORY` y `REVIEW_REPOSITORY`.
- `services/`: implementaciones HTTP.
- `state/`: `ProductStore`, `CartStore`, `WishlistStore` y `ReviewsStore` (reseñas públicas y alta del comprador vía `GET /tienda/items/:id/resenas` y `POST /comprador/resenas`).
- `constants/`: categorías y filtros.

Este dominio rompe el ciclo histórico entre productos, carrito y wishlist.
