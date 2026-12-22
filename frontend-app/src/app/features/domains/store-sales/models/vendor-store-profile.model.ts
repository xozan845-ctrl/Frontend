import type {
  StorePolicies,
  StorePersonalizationOrigin,
  StoreSection,
  StoreSocialLink,
  StoreTemplate,
  StoreTheme,
} from '@domains/storefront/public-api';

/** Perfil editable de la tienda del vendedor. */
export interface VendorStoreProfile {
  id: string;
  name: string;
  slug: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  department: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  // Contenido
  about: string;
  announcement: string;
  announcementLink: string;
  announcementActive: boolean;
  sections: StoreSection[];
  policies: StorePolicies;
  socials: StoreSocialLink[];
  // Personalización
  template: StoreTemplate;
  theme: StoreTheme;
  personalizationOrigin: StorePersonalizationOrigin;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroCtaUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoImageObjectId: string | null;
  seoImageUrl: string | null;
}

/** Datos comerciales y contacto público (`PATCH /tiendas/:id`). */
export interface StoreDataInput {
  name: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  department: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
}

export interface StoreContentInput {
  about: string;
  announcement: string;
  announcementLink: string;
  announcementActive: boolean;
  policies: StorePolicies;
  socials: StoreSocialLink[];
  sections: StoreSection[];
}

export interface StorePersonalizationInput {
  /** `null` = heredar de empresa/plataforma */
  template: StoreTemplate | null;
  /** `null` = limpiar overrides y heredar */
  theme: StoreTheme | null;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroCtaUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoImageObjectId: string | null;
}
