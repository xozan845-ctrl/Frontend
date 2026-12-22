/**
 * DTO flexible y tolerante a múltiples convenciones de backends
 * (camelCase, snake_case, Django, NestJS, Spring Boot, Strapi, etc.)
 */
export interface BackendProductDTO {
  id?: string | number;
  _id?: string | number;
  productId?: string | number;
  product_id?: string | number;
  sku?: string;

  name?: string;
  nombre?: string;
  title?: string;
  product_name?: string;
  label?: string;

  description?: string;
  descripcion?: string;
  details?: string;
  desc?: string;

  price?: number | string;
  precio_base?: number | string;
  unit_price?: number | string;
  cost?: number | string;
  amount?: number | string;

  originalPrice?: number | string;
  original_price?: number | string;
  compare_at_price?: number | string;

  imageUrl?: string;
  image_url?: string;
  image?: string;
  thumbnail?: string;
  photo?: string;

  images?: string[];
  gallery?: string[];
  photos?: string[];

  category?: string | { id?: string | number; name?: string; title?: string };
  categoria?: string;
  category_name?: string;
  categoryName?: string;
  department?: string;

  stock?: number;
  inventory?: number;
  quantity?: number;
  stock_quantity?: number;
  in_stock?: boolean;
  estado?: string;

  variants?: {
    colors?: { name: string; hex: string }[];
    specs?: string[];
  };
}

/** Oferta de Core Engine (`GET /tiendas/:id` → `data.ofertas[]`). Tolerante a `snake_case`. */
export interface BackendOfertaDTO {
  id?: string | number | null;
  item_id?: string | number | null;
  /** Nombre legado de `item_id` en fixtures anteriores. */
  producto_id?: string | number | null;
  item_type?: string | null;
  producto_nombre?: string;
  precio_venta?: number | string | null;
  precio_base?: number | string | null;
  stock?: number | string | null;
  sku?: string;
  tienda_id?: string | number | null;
  atributos?: Record<string, unknown> | null;
  imagen_objeto_id?: string | null;
  imagen_url?: string | null;
  moneda?: string | null;
  estado?: string | null;
  creado_en?: string | null;
}

export interface BackendTemaDTO {
  color_primario?: string;
  color_secundario?: string;
  color_acento?: string;
  color_fondo?: string;
  color_texto?: string;
  fuente?: string;
  radio_bordes?: number | string;
  modo?: string;
  colorPrimario?: string;
  colorSecundario?: string;
  colorAcento?: string;
  colorFondo?: string;
  colorTexto?: string;
  radioBordes?: number | string;
}

export interface BackendSeccionDTO {
  tipo?: string;
  visible?: boolean;
  orden?: number | string;
}

export interface BackendRedSocialDTO {
  red?: string;
  url?: string;
}

export interface BackendPoliticasDTO {
  envio?: string;
  devolucion?: string;
  privacidad?: string;
}

export interface BackendPersonalizacionOrigenDTO {
  plantilla?: string;
  tema?: string;
}

/** Tienda de Core Engine dentro del storefront (`tienda`). */
export interface BackendTiendaDTO {
  id?: string | number | null;
  vendedor_id?: string | number | null;
  vendorId?: string | number | null;
  nombre?: string;
  slug?: string;
  descripcion?: string;
  correo_contacto?: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
  departamento?: string;
  pais?: string;
  logo_objeto_id?: string | null;
  logo_url?: string | null;
  background_objeto_id?: string | null;
  background_media_type?: string | null;
  background_poster_objeto_id?: string | null;
  background_alt?: string;
  background_overlay?: number | string;
  background_position?: string;
  background_activo?: boolean;
  background_url?: string | null;
  background_poster_url?: string | null;
  background_movil_objeto_id?: string | null;
  background_movil_media_type?: string | null;
  background_movil_poster_objeto_id?: string | null;
  background_movil_alt?: string;
  background_movil_activo?: boolean;
  background_movil_url?: string | null;
  background_movil_poster_url?: string | null;
  plantilla?: string;
  tema?: BackendTemaDTO | null;
  origen_personalizacion?: BackendPersonalizacionOrigenDTO | null;
  hero_titulo?: string;
  hero_subtitulo?: string;
  hero_cta_texto?: string;
  hero_cta_url?: string;
  seo_titulo?: string;
  seo_descripcion?: string;
  seo_imagen_objeto_id?: string | null;
  seo_imagen_url?: string | null;
  secciones?: BackendSeccionDTO[];
  sobre_nosotros?: string;
  politicas?: BackendPoliticasDTO | null;
  redes?: BackendRedSocialDTO[];
  anuncio_texto?: string;
  anuncio_enlace?: string;
  anuncio_activo?: boolean;
  creado_en?: string;
  actualizado_en?: string;
}

/** Respuesta del storefront (`GET /tiendas/:id`). */
export interface BackendStorefrontDTO {
  tienda?: BackendTiendaDTO | null;
  ofertas?: BackendOfertaDTO[];
}
