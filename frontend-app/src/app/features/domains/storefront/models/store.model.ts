/**
 * Tienda (tenant) de Core Engine. El backend es **multi-tienda**: cada vendedor
 * tiene una tienda y publica sus propias ofertas. El storefront resuelve la
 * tienda desde la URL (`/tienda/:storeId`), nunca desde configuración estática.
 */
import type { MediaBackgroundConfig } from '@core/models/media-background.model';

export type StoreTemplate = 'clasica' | 'minimal' | 'boutique' | 'mercado';
export type StoreThemeFont = 'system' | 'inter' | 'poppins' | 'montserrat' | 'playfair';
export type StoreThemeMode = 'claro' | 'oscuro' | 'auto';

export interface StoreTheme {
  colorPrimario: string;
  colorSecundario: string;
  colorAcento: string;
  colorFondo: string;
  colorTexto: string;
  fuente: StoreThemeFont;
  radioBordes: number;
  modo: StoreThemeMode;
}

export type StoreSectionType =
  | 'hero'
  | 'destacados'
  | 'categorias'
  | 'ofertas'
  | 'sobre_nosotros'
  | 'politicas'
  | 'contacto'
  | 'redes';

export interface StoreSection {
  tipo: StoreSectionType;
  visible: boolean;
  orden: number;
}

export type StoreSocialNetwork =
  'instagram' | 'facebook' | 'tiktok' | 'x' | 'whatsapp' | 'youtube' | 'otra';

export interface StoreSocialLink {
  red: StoreSocialNetwork;
  url: string;
}

export interface StorePolicies {
  envio: string;
  devolucion: string;
  privacidad: string;
}

export type StorePersonalizationSource = 'tienda' | 'empresa' | 'plataforma' | 'defecto';

export interface StorePersonalizationOrigin {
  plantilla: StorePersonalizationSource;
  tema: StorePersonalizationSource;
}

export interface Store {
  id: string;
  /** Slug público; el id sigue siendo la clave interna del dominio. */
  slug?: string;
  vendorId: string;
  name: string;
  description: string;
  /** Correo de contacto público de la tienda. */
  contactEmail?: string;
  /** Teléfono o WhatsApp público de la tienda. */
  contactPhone?: string;
  /** Dirección física pública de la tienda. */
  address?: string;
  city?: string;
  department?: string;
  country?: string;
  /** Empresa propietaria (`empresa_id`); presente en la ficha del vendedor. */
  companyId?: string;
  companySlug?: string;
  /** Usuario propietario operativo (`propietario_usuario_id`). */
  ownerUserId?: string;
  /** Participación del vendedor sobre las ventas (0–100). */
  participationPercentage?: number;
  /** UUID del objeto de storage con el logo de la tienda. */
  logoObjectId?: string;
  /** URL pública del logo; puede venir derivada del backend. */
  logoUrl?: string;
  /** Logo de la empresa dueña, si el contrato de tienda lo incluye. */
  companyLogoUrl?: string;
  /** Fondo multimedia de la tienda (ADR-38), normalizado por el adapter. */
  background?: MediaBackgroundConfig;
  /** Fondo multimedia móvil de la tienda. */
  backgroundMobile?: MediaBackgroundConfig;
  /** Plantilla visual activa (`clasica`, `minimal`, `boutique`, `mercado`). */
  template?: StoreTemplate;
  /** Tema resuelto de la tienda; si falta se usa `DEFAULT_STORE_THEME`. */
  theme?: StoreTheme;
  /** Origen resuelto de plantilla y tema. */
  personalizationOrigin?: StorePersonalizationOrigin;
  heroTitle?: string;
  heroSubtitle?: string;
  heroCtaText?: string;
  heroCtaUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoImageObjectId?: string;
  seoImageUrl?: string;
  /** Secciones configuradas por la tienda; vacío delega el orden a la plantilla. */
  sections?: StoreSection[];
  about?: string;
  policies?: StorePolicies;
  socials?: StoreSocialLink[];
  announcement?: string;
  announcementLink?: string;
  announcementActive?: boolean;
  /** Fecha de creación ISO 8601 UTC. */
  createdAt?: string;
  updatedAt?: string;
}
