import type { VendorStoreProfile } from '../../models/vendor-store-profile.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

export function adaptVendorStoreProfileFromBackend(raw: unknown): VendorStoreProfile | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const name = toText(raw['nombre']);
  if (!id || !name) return null;
  const content = isRecord(raw['contenido']) ? raw['contenido'] : raw;
  return {
    id,
    name,
    slug: toText(raw['slug']),
    description: toText(raw['descripcion']),
    about: toText(content['sobre_nosotros']),
    announcement: toText(content['anuncio_texto']),
    announcementLink: toText(content['anuncio_enlace']),
    announcementActive: content['anuncio_activo'] === true,
  };
}
