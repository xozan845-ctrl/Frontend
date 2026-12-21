import type { CompanyStore } from './company-store.model';

/** Datos de ubicación que pueden venir de la tienda o de la empresa. */
export interface StoreLocationSource {
  address?: string;
  city?: string;
  department?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
}

/** Enlaces para abrir la ubicación de una tienda en Google Maps o Waze. */
export interface StoreMapLinks {
  googleMapsUrl: string;
  wazeUrl: string;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

function clean(value: string | undefined): string {
  return value?.trim() ?? '';
}

function validCoordinates(source: StoreLocationSource | undefined): Coordinates | null {
  if (!source) return null;
  const { latitude, longitude } = source;
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }
  return { latitude, longitude };
}

function addressQuery(source: StoreLocationSource | undefined): string {
  if (!source) return '';
  const parts = [source.address, source.city, source.department, source.country]
    .map(clean)
    .filter(Boolean);
  return [...new Set(parts)].join(', ');
}

/**
 * Construye los enlaces de Google Maps y Waze para la ubicación de una tienda.
 * Prioriza coordenadas de la tienda, luego su dirección y, si faltan, usa la
 * ubicación de respaldo (empresa) o el nombre de la tienda como búsqueda.
 */
export function buildStoreMapLinks(
  store: Pick<CompanyStore, 'name'> & StoreLocationSource,
  fallback?: StoreLocationSource,
): StoreMapLinks | null {
  const coordinates = validCoordinates(store) ?? validCoordinates(fallback);
  const query = addressQuery(store) || addressQuery(fallback) || clean(store.name);
  if (!coordinates && !query) return null;

  if (coordinates) {
    const point = `${coordinates.latitude},${coordinates.longitude}`;
    return {
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${point}`,
      wazeUrl: `https://www.waze.com/ul?ll=${point}&navigate=yes`,
    };
  }

  const encodedQuery = encodeURIComponent(query);
  return {
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`,
    wazeUrl: `https://www.waze.com/ul?q=${encodedQuery}&navigate=yes`,
  };
}
