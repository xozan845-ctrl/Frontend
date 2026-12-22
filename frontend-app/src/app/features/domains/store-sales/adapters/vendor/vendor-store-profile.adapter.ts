import { resolveApiAssetUrl } from '@core/config/asset-url.config';
import {
  DEFAULT_STORE_THEME,
  normalizeStorePersonalizationOrigin,
  normalizeStorePolicies,
  normalizeStoreSections,
  normalizeStoreSocials,
  normalizeStoreTemplate,
  normalizeStoreTheme,
} from '@domains/storefront/public-api';
import type { VendorStoreProfile } from '../../models/vendor-store-profile.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function toOptionalNumber(value: unknown): number | null {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

export function adaptVendorStoreProfileFromBackend(raw: unknown): VendorStoreProfile | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']).trim();
  const name = toText(raw['nombre']).trim();
  if (!id || !name) return null;

  const content = isRecord(raw['contenido']) ? raw['contenido'] : raw;
  const personalization = isRecord(raw['personalizacion']) ? raw['personalizacion'] : raw;
  const themeRaw = personalization['tema'] ?? raw['tema'];
  const templateRaw = personalization['plantilla'] ?? raw['plantilla'];
  const originRaw = raw['origen_personalizacion'] ?? personalization['origen_personalizacion'];
  const seoImageUrl = resolveApiAssetUrl(toText(raw['seo_imagen_url']) || null);

  return {
    id,
    name,
    slug: toText(raw['slug']),
    description: toText(raw['descripcion']),
    contactEmail: toText(raw['correo_contacto']),
    contactPhone: toText(raw['telefono']),
    address: toText(raw['direccion']),
    city: toText(raw['ciudad']),
    department: toText(raw['departamento']),
    country: toText(raw['pais']),
    latitude: toOptionalNumber(raw['latitud']),
    longitude: toOptionalNumber(raw['longitud']),
    about: toText(content['sobre_nosotros']),
    announcement: toText(content['anuncio_texto']),
    announcementLink: toText(content['anuncio_enlace']),
    announcementActive: content['anuncio_activo'] === true,
    sections: Array.isArray(content['secciones'])
      ? normalizeStoreSections(content['secciones'])
      : [],
    policies: normalizeStorePolicies(content['politicas'] ?? raw['politicas']),
    socials: Array.isArray(content['redes'])
      ? normalizeStoreSocials(content['redes'])
      : Array.isArray(raw['redes'])
        ? normalizeStoreSocials(raw['redes'])
        : [],
    template: normalizeStoreTemplate(templateRaw),
    theme: themeRaw ? normalizeStoreTheme(themeRaw) : { ...DEFAULT_STORE_THEME },
    personalizationOrigin: normalizeStorePersonalizationOrigin(originRaw),
    heroTitle: toText(personalization['hero_titulo'] ?? raw['hero_titulo']),
    heroSubtitle: toText(personalization['hero_subtitulo'] ?? raw['hero_subtitulo']),
    heroCtaText: toText(personalization['hero_cta_texto'] ?? raw['hero_cta_texto']),
    heroCtaUrl: toText(personalization['hero_cta_url'] ?? raw['hero_cta_url']),
    seoTitle: toText(personalization['seo_titulo'] ?? raw['seo_titulo']),
    seoDescription: toText(personalization['seo_descripcion'] ?? raw['seo_descripcion']),
    seoImageObjectId:
      toText(personalization['seo_imagen_objeto_id'] ?? raw['seo_imagen_objeto_id']) || null,
    seoImageUrl,
  };
}
