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
