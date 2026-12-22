import { Product } from '../../models/product.model';
import {
  Store,
  type StorePersonalizationOrigin,
  type StorePolicies,
  type StoreSection,
  type StoreSectionType,
  type StoreSocialLink,
  type StoreSocialNetwork,
  type StoreTemplate,
  type StoreTheme,
  type StoreThemeFont,
  type StoreThemeMode,
} from '../../models/store.model';
import {
  BackendProductDTO,
  BackendOfertaDTO,
  BackendTiendaDTO,
  BackendStorefrontDTO,
} from '../../models/product.dto';
import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { resolveApiAssetUrl } from '@core/config/asset-url.config';
import {
  DEFAULT_STORE_THEME,
  EMPTY_STORE_POLICIES,
  STORE_SECTION_TYPES,
  STORE_SOCIAL_NETWORKS,
  STORE_TEMPLATES,
  STORE_THEME_FONTS,
  STORE_THEME_MODES,
  isStoreHexColor,
} from '../../constants/storefront.constants';
import {
  EMPTY_MEDIA_BACKGROUND,
  clampMediaBackgroundOverlay,
  type MediaBackgroundConfig,
  type MediaBackgroundMediaType,
  type MediaBackgroundPosition,
} from '@core/models/media-background.model';
import { environment } from '../../../../../../environments/environment';
import type { CatalogEntry } from '../../models/catalog-entry.model';

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80';

/**
 * Convierte cualquier formato de producto de un backend al modelo de dominio Product.
 * Es totalmente tolerante a camelCase, snake_case, nombres alternativos y tipos de datos (strings numéricos).
 */
export function adaptProductFromBackend(raw: unknown): Product {
  if (!raw || typeof raw !== 'object') {
    return {
      id: `prod-${Date.now()}`,
      name: 'Producto sin nombre',
      description: '',
      price: 0,
      imageUrl: DEFAULT_FALLBACK_IMAGE,
      category: 'General',
      stock: 0,
    };
  }

  const dto = raw as BackendProductDTO;

  // Normalizar ID
  const rawId =
    dto.id ??
    dto._id ??
    dto.productId ??
    dto.product_id ??
    `p-${Math.random().toString(36).slice(2, 8)}`;
  const id: string | number = typeof rawId === 'number' ? rawId : String(rawId);

  // Normalizar Nombre / Título
  const name =
    dto.nombre || dto.name || dto.title || dto.product_name || dto.label || 'Producto sin nombre';

  // Normalizar Descripción
  const description = dto.descripcion || dto.description || dto.details || dto.desc || '';

  // Normalizar Precio
  const rawPrice = dto.precio_base ?? dto.price ?? dto.unit_price ?? dto.cost ?? dto.amount ?? 0;
  const price = typeof rawPrice === 'number' ? rawPrice : parseFloat(String(rawPrice)) || 0;

  // Normalizar Precio Original (si existe)
  const rawOrigPrice = dto.originalPrice ?? dto.original_price ?? dto.compare_at_price;
  const originalPrice =
    rawOrigPrice != null
      ? typeof rawOrigPrice === 'number'
        ? rawOrigPrice
        : parseFloat(String(rawOrigPrice))
      : undefined;

  // Normalizar Imagen Principal
  const imageUrl =
    dto.imageUrl ||
    dto.image_url ||
    dto.image ||
    dto.thumbnail ||
    dto.photo ||
    DEFAULT_FALLBACK_IMAGE;

  // Normalizar Galería de Imágenes
  const images = dto.images || dto.gallery || dto.photos || [imageUrl];

  // Normalizar Categoría
  let category = 'General';
  if (typeof dto.categoria === 'string' && dto.categoria.trim().length > 0) {
    category = dto.categoria.trim();
  } else if (typeof dto.category === 'string' && dto.category.trim().length > 0) {
    category = dto.category.trim();
  } else if (dto.category && typeof dto.category === 'object') {
    category = dto.category.name || dto.category.title || 'General';
  } else if (dto.category_name || dto.categoryName || dto.department) {
    category = (dto.category_name || dto.categoryName || dto.department)!.trim();
  }

  // Normalizar Stock
  let stock: number;
  if (dto.stock != null) stock = Number(dto.stock);
  else if (dto.inventory != null) stock = Number(dto.inventory);
  else if (dto.quantity != null) stock = Number(dto.quantity);
  else if (dto.stock_quantity != null) stock = Number(dto.stock_quantity);
  else if (dto.in_stock != null) stock = dto.in_stock ? 10 : 0;
  else stock = 10; // Stock default si el backend no maneja inventario

  // Normalizar Variantes
  const variants = dto.variants;

  return {
    id,
    name,
    description,
    price,
    originalPrice: originalPrice && originalPrice > price ? originalPrice : undefined,
    imageUrl,
    images: images.length > 0 ? images : [imageUrl],
    category,
    stock,
    variants,
  };
}

/**
 * Convierte cualquier respuesta de lista de productos (plana o paginada) a Product[]
 */
export function adaptProductListFromBackend(response: unknown): Product[] {
  const items = unwrapApiListResponse(response);
  return items.map(adaptProductFromBackend);
}

/**
 * Convierte cualquier respuesta de producto individual a Product
 */
export function adaptSingleProductFromBackend(response: unknown): Product {
  const item = unwrapApiSingleResponse(response);
  return adaptProductFromBackend(item);
}

/**
 * Ofertas del storefront (Core Engine `GET /tiendas/:id` → `{ tienda, ofertas }`).
 * El `id` de la oferta es el `oferta_id` que exige el checkout. Las ofertas solo
 * traen `producto_nombre`/`precio_venta`/`stock`/`sku`, así que la descripción y
 * la categoría se enriquecen desde el catálogo (`catalog`).
 */
export function adaptOfertaListFromBackend(
  response: unknown,
  catalog?: Map<string, CatalogEntry>,
): Product[] {
  const ofertas = storefrontPayload(response).ofertas;
  if (!Array.isArray(ofertas)) return [];
  return ofertas.map((oferta) => adaptOfertaFromBackend(oferta, catalog));
}

function textoAtributo(atributos: Record<string, unknown>, claves: readonly string[]): string {
  for (const clave of claves) {
    const valor = atributos[clave];
    if (typeof valor === 'string' && valor.trim()) return valor.trim();
    if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
      const nombre =
        (valor as { name?: unknown; nombre?: unknown }).name ??
        (valor as { nombre?: unknown }).nombre;
      if (typeof nombre === 'string' && nombre.trim()) return nombre.trim();
    }
  }
  return '';
}

export function adaptOfertaFromBackend(raw: unknown, catalog?: Map<string, CatalogEntry>): Product {
  const oferta = (raw ?? {}) as BackendOfertaDTO;
  const rawPrice = oferta.precio_venta ?? oferta.precio_base ?? 0;
  const price = typeof rawPrice === 'number' ? rawPrice : parseFloat(String(rawPrice)) || 0;
  const sku = typeof oferta.sku === 'string' ? oferta.sku : '';
  const itemId = oferta.item_id ?? oferta.producto_id;
  const atributos =
    oferta.atributos && typeof oferta.atributos === 'object' && !Array.isArray(oferta.atributos)
      ? (oferta.atributos as Record<string, unknown>)
      : {};

  const entry = catalog?.get(String(itemId ?? '')) ?? (sku ? catalog?.get(sku) : undefined);
  const descripcionAtributo = textoAtributo(atributos, ['descripcion', 'description']);
  const categoriaAtributo = textoAtributo(atributos, ['categoria', 'category']);

  return {
    id: (oferta.id ?? `of-${Date.now()}`) as string | number,
    itemId:
      itemId !== undefined && itemId !== null && String(itemId).trim() !== ''
        ? String(itemId)
        : undefined,
    name: typeof oferta.producto_nombre === 'string' ? oferta.producto_nombre : 'Producto',
    description: entry?.description || descripcionAtributo || (sku ? `SKU ${sku}` : ''),
    imageUrl:
      typeof oferta.imagen_url === 'string' && oferta.imagen_url
        ? oferta.imagen_url
        : DEFAULT_FALLBACK_IMAGE,
    price,
    category: entry?.category || categoriaAtributo || 'General',
    stock: Number(oferta.stock ?? 0),
  };
}

/**
 * Índice de productos de catálogo (`GET /catalog/items`) por `id` y por
 * `sku`, para enriquecer las ofertas del storefront. Tolera respuesta envuelta
 * en `{ data, meta }` o `{ data: { items } }`.
 */
export function buildCatalogLookup(response: unknown): Map<string, CatalogEntry> {
  const lookup = new Map<string, CatalogEntry>();
  const payload = unwrapApiSingleResponse(response) ?? response;
  for (const raw of unwrapApiListResponse(payload)) {
    if (!raw || typeof raw !== 'object') continue;
    const producto = raw as BackendProductDTO;
    const entry: CatalogEntry = {
      description: typeof producto.descripcion === 'string' ? producto.descripcion : '',
      category:
        typeof producto.categoria === 'string' && producto.categoria ? producto.categoria : '',
    };
    for (const key of [producto.id, producto._id, producto.sku]) {
      if (key !== undefined && key !== null && key !== '') {
        lookup.set(String(key), entry);
      }
    }
  }
  return lookup;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function pickString(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function pickNumber(record: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = record[key];
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
          ? Number(value)
          : Number.NaN;
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function validColor(value: string, fallback: string): string {
  return value && isStoreHexColor(value) ? value.toUpperCase() : fallback;
}

export function normalizeStoreTemplate(value: unknown): StoreTemplate {
  return STORE_TEMPLATES.includes(value as StoreTemplate) ? (value as StoreTemplate) : 'clasica';
}

export function normalizeStoreTheme(raw: unknown): StoreTheme {
  const record = asRecord(raw) ?? {};
  const fontRaw = pickString(record, ['fuente', 'font']);
  const modeRaw = pickString(record, ['modo', 'mode']);
  const radiusRaw = pickNumber(record, ['radio_bordes', 'radioBordes']);
  return {
    colorPrimario: validColor(
      pickString(record, ['color_primario', 'colorPrimario']),
      DEFAULT_STORE_THEME.colorPrimario,
    ),
    colorSecundario: validColor(
      pickString(record, ['color_secundario', 'colorSecundario']),
      DEFAULT_STORE_THEME.colorSecundario,
    ),
    colorAcento: validColor(
      pickString(record, ['color_acento', 'colorAcento']),
      DEFAULT_STORE_THEME.colorAcento,
    ),
    colorFondo: validColor(
      pickString(record, ['color_fondo', 'colorFondo']),
      DEFAULT_STORE_THEME.colorFondo,
    ),
    colorTexto: validColor(
      pickString(record, ['color_texto', 'colorTexto']),
      DEFAULT_STORE_THEME.colorTexto,
    ),
    fuente: STORE_THEME_FONTS.includes(fontRaw as StoreThemeFont)
      ? (fontRaw as StoreThemeFont)
      : DEFAULT_STORE_THEME.fuente,
    radioBordes:
      radiusRaw === null
        ? DEFAULT_STORE_THEME.radioBordes
        : Math.min(32, Math.max(0, Math.trunc(radiusRaw))),
    modo: STORE_THEME_MODES.includes(modeRaw as StoreThemeMode)
      ? (modeRaw as StoreThemeMode)
      : DEFAULT_STORE_THEME.modo,
  };
}

export function normalizeStoreSections(raw: unknown): StoreSection[] {
  if (!Array.isArray(raw)) return [];
  const byType = new Map<StoreSectionType, StoreSection>();
  raw.forEach((entry, index) => {
    const record = asRecord(entry);
    if (!record) return;
    const tipo = pickString(record, ['tipo']);
    if (!STORE_SECTION_TYPES.includes(tipo as StoreSectionType)) return;
    if (byType.has(tipo as StoreSectionType)) return;
    const visible = typeof record['visible'] === 'boolean' ? record['visible'] : true;
    const ordenRaw = pickNumber(record, ['orden']);
    const orden = ordenRaw === null ? index : Math.max(0, Math.trunc(ordenRaw));
    byType.set(tipo as StoreSectionType, { tipo: tipo as StoreSectionType, visible, orden });
  });
  return [...byType.values()].sort((a, b) => a.orden - b.orden).slice(0, 12);
}

export function normalizeStorePolicies(raw: unknown): StorePolicies {
  const record = asRecord(raw);
  if (!record) return { ...EMPTY_STORE_POLICIES };
  return {
    envio: pickString(record, ['envio']),
    devolucion: pickString(record, ['devolucion']),
    privacidad: pickString(record, ['privacidad']),
  };
}

export function normalizeStoreSocials(raw: unknown): StoreSocialLink[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(STORE_SOCIAL_NETWORKS);
  const seen = new Set<string>();
  const socials: StoreSocialLink[] = [];
  for (const entry of raw) {
    if (socials.length >= 6) break;
    const record = asRecord(entry);
    if (!record) continue;
    const red = pickString(record, ['red']);
    const url = pickString(record, ['url']);
    if (!allowed.has(red) || !url.startsWith('https://') || seen.has(red)) continue;
    seen.add(red);
    socials.push({ red: red as StoreSocialNetwork, url });
  }
  return socials;
}

export function normalizeStorePersonalizationOrigin(raw: unknown): StorePersonalizationOrigin {
  const record = asRecord(raw) ?? {};
  const allowed = ['tienda', 'empresa', 'plataforma', 'defecto'] as const;
  const source = (value: string): StorePersonalizationOrigin['plantilla'] =>
    allowed.includes(value as StorePersonalizationOrigin['plantilla'])
      ? (value as StorePersonalizationOrigin['plantilla'])
      : 'defecto';
  return {
    plantilla: source(pickString(record, ['plantilla'])),
    tema: source(pickString(record, ['tema'])),
  };
}

function readBgString(record: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    if (!(key in record)) continue;
    const value = record[key];
    if (value === null || value === '') return null;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function readBgNumber(record: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return null;
}

function inferBackgroundMediaType(
  value: string | null,
  url: string | null,
): MediaBackgroundMediaType | null {
  if (value === 'video') return 'video';
  if (value === 'imagen' || value === 'image') return 'imagen';
  const path = (url ?? '').split(/[?#]/)[0]?.toLowerCase() ?? '';
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(path)) return 'video';
  return url ? 'imagen' : null;
}

function publicStorageUrl(objectId: string): string {
  const base = (environment.apiUrl ?? '').replace(/\/+$/, '');
  const endpoint = environment.apiConfig?.endpoints?.storage || '/storage';
  return `${base}${endpoint}/public/objetos/${encodeURIComponent(objectId)}`;
}

function adaptStoreBackground(
  raw: Record<string, unknown>,
  prefijo = 'background',
): MediaBackgroundConfig {
  const claves = (campo: string, camel: string): string[] =>
    prefijo === 'background' ? [`background_${campo}`, camel] : [`${prefijo}_${campo}`];
  const objectId = readBgString(raw, claves('objeto_id', 'backgroundObjectId'));
  if (!objectId) return { ...EMPTY_MEDIA_BACKGROUND };
  const rawUrl = readBgString(raw, claves('url', 'backgroundUrl'));
  const url = resolveApiAssetUrl(rawUrl) ?? (rawUrl ? null : publicStorageUrl(objectId));
  const posterObjectId = readBgString(raw, claves('poster_objeto_id', 'backgroundPosterObjectId'));
  const rawPosterUrl = readBgString(raw, claves('poster_url', 'backgroundPosterUrl'));
  const posterUrl =
    resolveApiAssetUrl(rawPosterUrl) ??
    (posterObjectId && !rawPosterUrl ? publicStorageUrl(posterObjectId) : null);
  const mediaType = inferBackgroundMediaType(
    readBgString(raw, claves('media_type', 'backgroundMediaType')),
    url,
  );
  const activo = raw[claves('activo', 'backgroundActivo')[0]];
  const activoCamel = raw[claves('activo', 'backgroundActivo')[1]];
  const active = typeof activo === 'boolean' ? activo : activoCamel === true;
  const positionRaw = readBgString(raw, claves('position', 'backgroundPosition'));
  const positions: readonly MediaBackgroundPosition[] = [
    'center',
    'top',
    'bottom',
    'left',
    'right',
  ];
  const position = positions.includes(positionRaw as MediaBackgroundPosition)
    ? (positionRaw as MediaBackgroundPosition)
    : 'center';
  return {
    objectId,
    mediaType,
    url,
    posterObjectId,
    posterUrl,
    alt: (readBgString(raw, claves('alt', 'backgroundAlt')) ?? '').slice(0, 160),
    overlay: clampMediaBackgroundOverlay(
      readBgNumber(raw, claves('overlay', 'backgroundOverlay')) ?? EMPTY_MEDIA_BACKGROUND.overlay,
    ),
    position,
    active,
  };
}

function withDerivedBackgroundUrls(config: MediaBackgroundConfig): MediaBackgroundConfig {
  const url = config.url ?? (config.objectId ? publicStorageUrl(config.objectId) : null);
  const posterUrl =
    config.posterUrl ?? (config.posterObjectId ? publicStorageUrl(config.posterObjectId) : null);
  if (url === config.url && posterUrl === config.posterUrl) return config;
  return { ...config, url, posterUrl };
}

function assignOptionalText<K extends keyof Store>(target: Store, key: K, value: unknown): void {
  if (typeof value === 'string') target[key] = value as Store[K];
}

/**
 * Tienda de Core Engine (`GET /tiendas/:id` → `tienda`). Tolerante a
 * `snake_case`/`camelCase`; devuelve `null` si no hay id.
 */
export function adaptStoreFromBackend(raw: unknown): Store | null {
  if (!raw || typeof raw !== 'object') return null;
  const tienda = raw as BackendTiendaDTO;
  const id = tienda.id;
  if (id === null || id === undefined || id === '') return null;

  const store: Store = {
    id: String(id),
    vendorId: String(tienda.vendedor_id ?? tienda.vendorId ?? ''),
    name: typeof tienda.nombre === 'string' ? tienda.nombre : 'Tienda',
    description: typeof tienda.descripcion === 'string' ? tienda.descripcion : '',
  };

  if (typeof tienda.slug === 'string' && tienda.slug) store.slug = tienda.slug;
  if (typeof tienda.logo_objeto_id === 'string' && tienda.logo_objeto_id) {
    store.logoObjectId = tienda.logo_objeto_id;
  }
  const logoUrl = resolveApiAssetUrl(tienda.logo_url);
  if (logoUrl) store.logoUrl = logoUrl;

  const background = withDerivedBackgroundUrls(adaptStoreBackground(asRecord(tienda) ?? {}));
  if (background.objectId) store.background = background;
  const backgroundMobile = withDerivedBackgroundUrls(
    adaptStoreBackground(asRecord(tienda) ?? {}, 'background_movil'),
  );
  if (backgroundMobile.objectId) store.backgroundMobile = backgroundMobile;

  if (tienda.plantilla !== undefined && tienda.plantilla !== null) {
    store.template = normalizeStoreTemplate(tienda.plantilla);
  }
  if (tienda.tema !== undefined && tienda.tema !== null) {
    store.theme = normalizeStoreTheme(tienda.tema);
  }
  if (tienda.origen_personalizacion !== undefined && tienda.origen_personalizacion !== null) {
    store.personalizationOrigin = normalizeStorePersonalizationOrigin(
      tienda.origen_personalizacion,
    );
  }

  assignOptionalText(store, 'heroTitle', tienda.hero_titulo);
  assignOptionalText(store, 'heroSubtitle', tienda.hero_subtitulo);
  assignOptionalText(store, 'heroCtaText', tienda.hero_cta_texto);
  assignOptionalText(store, 'heroCtaUrl', tienda.hero_cta_url);
  assignOptionalText(store, 'seoTitle', tienda.seo_titulo);
  assignOptionalText(store, 'seoDescription', tienda.seo_descripcion);
  if (typeof tienda.seo_imagen_objeto_id === 'string' && tienda.seo_imagen_objeto_id) {
    store.seoImageObjectId = tienda.seo_imagen_objeto_id;
  }
  const seoImageUrl = resolveApiAssetUrl(tienda.seo_imagen_url);
  if (seoImageUrl) store.seoImageUrl = seoImageUrl;

  if (Array.isArray(tienda.secciones)) store.sections = normalizeStoreSections(tienda.secciones);
  assignOptionalText(store, 'about', tienda.sobre_nosotros);
  if (tienda.politicas && typeof tienda.politicas === 'object') {
    store.policies = normalizeStorePolicies(tienda.politicas);
  }
  if (Array.isArray(tienda.redes)) store.socials = normalizeStoreSocials(tienda.redes);
  assignOptionalText(store, 'announcement', tienda.anuncio_texto);
  assignOptionalText(store, 'announcementLink', tienda.anuncio_enlace);
  if (typeof tienda.anuncio_activo === 'boolean') store.announcementActive = tienda.anuncio_activo;
  if (typeof tienda.creado_en === 'string' && tienda.creado_en) store.createdAt = tienda.creado_en;
  if (typeof tienda.actualizado_en === 'string' && tienda.actualizado_en) {
    store.updatedAt = tienda.actualizado_en;
  }

  return store;
}

function storefrontPayload(response: unknown): BackendStorefrontDTO {
  const payload = unwrapApiSingleResponse(response);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {};
  return payload as BackendStorefrontDTO;
}

/**
 * Storefront completo de una tienda (`GET /tiendas/:id` → `{ data: { tienda, ofertas }, meta }`,
 * o `{ tienda, ofertas }` sin envelope). Las ofertas se mapean a `Product`
 * (su `id` es el `oferta_id` del checkout).
 */
export function adaptStorefrontFromBackend(
  response: unknown,
  catalogResponse?: unknown,
): {
  store: Store | null;
  products: Product[];
} {
  const catalog = catalogResponse ? buildCatalogLookup(catalogResponse) : undefined;
  const storefront = storefrontPayload(response);

  return {
    store: adaptStoreFromBackend(storefront.tienda),
    products: adaptOfertaListFromBackend(response, catalog),
  };
}
