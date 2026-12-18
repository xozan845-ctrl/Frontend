import { Store } from '../../../shop/public-api';
import { CatalogProductOption } from '../../models/store-wizard.model';
import { BackendProductoCatalogoDTO, BackendTiendaDTO } from '../../models/store.dto';
import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { adaptMediaBackgroundFromBackend } from '@domains/media-background/public-api';

/**
 * Tienda del vendedor (`POST /vendedores/tienda`, `GET /vendedores/me/tienda`).
 * Tolerante a `snake_case`/`camelCase` y al envelope `{ data }`; `null` si no
 * hay id.
 */
export function adaptStoreFromBackend(raw: unknown): Store | null {
  const tienda = unwrapApiSingleResponse<BackendTiendaDTO>(raw);
  if (!tienda || typeof tienda !== 'object') return null;
  const id = tienda.id;
  if (id === null || id === undefined || id === '') return null;

  const background = adaptMediaBackgroundFromBackend(tienda);

  return {
    id: String(id),
    ...(typeof tienda.slug === 'string' && tienda.slug ? { slug: tienda.slug } : {}),
    vendorId: String(tienda.vendedor_id ?? tienda.vendorId ?? ''),
    name: typeof tienda.nombre === 'string' ? tienda.nombre : 'Tienda',
    description: typeof tienda.descripcion === 'string' ? tienda.descripcion : '',
    ...(background.objectId ? { background } : {}),
    ...(tienda.empresa_id !== null && tienda.empresa_id !== undefined && tienda.empresa_id !== ''
      ? { companyId: String(tienda.empresa_id) }
      : {}),
    ...(typeof tienda.empresa_slug === 'string' && tienda.empresa_slug
      ? { companySlug: tienda.empresa_slug }
      : {}),
    ...(tienda.propietario_usuario_id !== null &&
    tienda.propietario_usuario_id !== undefined &&
    tienda.propietario_usuario_id !== ''
      ? { ownerUserId: String(tienda.propietario_usuario_id) }
      : {}),
    ...(tienda.participacion_porcentaje !== null &&
    tienda.participacion_porcentaje !== undefined &&
    Number.isFinite(Number(tienda.participacion_porcentaje))
      ? { participationPercentage: Number(tienda.participacion_porcentaje) }
      : {}),
    ...(typeof tienda.creado_en === 'string' && tienda.creado_en
      ? { createdAt: tienda.creado_en }
      : {}),
    ...(typeof (tienda.logo_objeto_id ?? tienda.logoObjectId) === 'string' &&
    (tienda.logo_objeto_id ?? tienda.logoObjectId)
      ? { logoObjectId: String(tienda.logo_objeto_id ?? tienda.logoObjectId) }
      : {}),
    ...(typeof (tienda.logo_url ?? tienda.logoUrl ?? tienda.imagen_url ?? tienda.imagenUrl) ===
      'string' &&
    (tienda.logo_url ?? tienda.logoUrl ?? tienda.imagen_url ?? tienda.imagenUrl)
      ? {
          logoUrl: String(
            tienda.logo_url ?? tienda.logoUrl ?? tienda.imagen_url ?? tienda.imagenUrl,
          ),
        }
      : {}),
    ...(typeof (tienda.empresa_logo_url ?? tienda.company_logo_url ?? tienda.companyLogoUrl) ===
      'string' &&
    (tienda.empresa_logo_url ?? tienda.company_logo_url ?? tienda.companyLogoUrl)
      ? {
          companyLogoUrl: String(
            tienda.empresa_logo_url ?? tienda.company_logo_url ?? tienda.companyLogoUrl,
          ),
        }
      : {}),
  };
}

/** Catálogo global de productos como opciones para publicar (`GET /catalog/productos`). */
export function adaptCatalogOptionsFromBackend(response: unknown): CatalogProductOption[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => {
      if (!raw || typeof raw !== 'object') return null;
      const producto = raw as BackendProductoCatalogoDTO;
      const id = producto.item_id ?? producto.id;
      if (id === null || id === undefined || id === '') return null;

      const rawPriceCents = producto.precio_base_cents;
      const priceCents =
        rawPriceCents === null || rawPriceCents === undefined || rawPriceCents === ''
          ? Number.NaN
          : Number(rawPriceCents);
      const directPrice = Number(producto.precio_base ?? producto.precio);
      const basePrice = Number.isFinite(priceCents)
        ? priceCents / 100
        : Number.isFinite(directPrice)
          ? directPrice
          : 0;

      return {
        id: String(id),
        name: typeof producto.nombre === 'string' ? producto.nombre : 'Producto',
        sku:
          typeof producto.codigo === 'string'
            ? producto.codigo
            : typeof producto.sku === 'string'
              ? producto.sku
              : '',
        basePrice,
      };
    })
    .filter((option): option is CatalogProductOption => option !== null);
}
