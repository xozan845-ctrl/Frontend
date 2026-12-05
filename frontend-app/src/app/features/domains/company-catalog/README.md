# domains/company-catalog/ — Catálogo administrable de empresa

Dominio de productos, servicios, combos, promociones, listas de precio y
operaciones de inventario del workspace de empresa. Consume el catálogo maestro
de `domains/catalog`.

- `models/`: filas, formularios, operaciones, precios, importación CSV y servicios.
- `adapters/`: normalización de productos, servicios, operaciones y precios.
- `repositories/`: puertos de servicios, operaciones y listas de precio.
- `services/`: implementaciones HTTP.
- `state/`: `CompanyProductsStore`, `CompanyServicesStore`,
  `CompanyCatalogOperationsStore` y `CompanyPricingStore`.
- `constants/`: unidades, tamaños de página y etiquetas.

La composición visual vive en `features/modules/company/catalog`.
