# modules/company/catalog/ — Composición del catálogo de empresa

Módulo de workspace que compone la administración de productos, servicios y
materia prima de la empresa sobre `features/domains/company-catalog` y el
catálogo maestro de `features/domains/catalog`.

- `pages/company-products`: KPIs, pestañas, filtros, tabla y acciones del
  catálogo.
- `components/company-catalog-table`: tabla presentacional de productos,
  servicios y materia prima.
- `components/company-product-modal`: alta/edición de productos y servicios.
- `components/company-price-lists-section`: listas de precio y precios por
  producto (segmentos y rangos de cantidad).
- `components/company-price-list-modal`: alta/edición de listas.
- `components/company-price-modal`: alta/edición de precios de una lista.
- `components/company-product-pricing-section`: tarifas por fecha y escalas por
  cantidad de un producto.
- `components/company-tariff-modal`: alta/edición de tarifas.
- `components/company-scale-modal`: alta/edición de escalas.
- `components/company-coupons-section`: cupones y su vigencia.
- `components/company-coupon-modal`: alta/edición de cupones.
- `components/company-attributes-section`: esquemas por categoría y valores
  dinámicos del producto.
- `components/company-attribute-schema-modal`: alta/edición de esquemas.
- `components/company-serial-section`: series y estado de serialización.
- `components/company-serial-modal`: alta/edición de unidades serializadas.
- `components/company-images-section`: imágenes del producto con storage-service.
- `components/company-locations-section`: ubicaciones, stock por ubicación y
  transferencias.
- `components/company-location-modal`: alta/edición de ubicaciones.
- `catalog.routes.ts`: ruta lazy y providers de stores y puertos de catálogo.

La empresa carga este módulo desde `COMPANY_ROUTES`. Los modelos, constantes,
adaptadores y stores viven en `features/domains/company-catalog`; el catálogo
maestro (producto, puerto y servicio) en `features/domains/catalog`. El módulo
no duplica dominio ni estado (ADR-65, ADR-76).
