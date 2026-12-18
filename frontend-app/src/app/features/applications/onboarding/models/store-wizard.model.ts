import type { CompanyType } from '../../company/public-api';

/** Paso del asistente de creación de tienda. */
export interface WizardStep {
  id: number;
  label: string;
}

/** Pasos: 1 Cuenta · 2 Empresa y tienda · 3 Productos · 4 Listo. */
export const WIZARD_STEPS: readonly WizardStep[] = [
  { id: 1, label: 'Cuenta' },
  { id: 2, label: 'Empresa y tienda' },
  { id: 3, label: 'Productos' },
  { id: 4, label: 'Listo' },
];

/** Opción del catálogo global para publicar como oferta (`GET /catalog/productos`). */
export interface CatalogProductOption {
  id: string;
  name: string;
  sku: string;
  /** Precio base en córdobas. */
  basePrice: number;
}

/** Modalidad logística que se elige al crear la empresa en el onboarding. */
export type StoreCompanyMode = 'plataforma' | 'propia' | 'hibrida';

/** Empresa que se crea junto a la tienda cuando el usuario aún no tiene tenant. */
export interface StoreCompanySetup {
  name: string;
  /** Nombre del negocio principal; si falta el backend usa el de la empresa. */
  businessName?: string;
  /** Vertical operativa elegida (`GET /packs/verticales`). */
  verticalId: string;
  /** Pack versionado elegido (`GET /packs?vertical_id=...`). */
  packCode: string;
  packVersion: number;
  /** Región tributaria admitida por el pack (`GET /packs/:codigo/:version/regiones`). */
  region: string;
  /**
   * Campos legacy (`tipo_empresa`/`modalidad_logistica`). El backend v2 deriva
   * el modelo del pack; se conservan solo para compatibilidad de despliegue.
   */
  logisticsMode?: StoreCompanyMode;
  type?: CompanyType;
  /** Archivo elegido en el paso 2; se sube tras crear la empresa. */
  logoFile?: File;
}

/** Datos del formulario de creación de tienda (`POST /vendedores/tienda`). */
export interface StoreDraft {
  name: string;
  description: string;
  /** Solo se envía si el empresario aún no tiene empresa (`POST /empresas`). */
  company?: StoreCompanySetup;
  /** El propietario crea productos propios y no necesita el catálogo compartido. */
  loadCatalog?: boolean;
}

/** Oferta publicada con un precio de reventa absoluto. */
export interface OfferDraft {
  productId: string;
  salePrice: number;
}

/** Producto que el propietario crea y publica durante el onboarding. */
export interface CreateStoreProductDraft {
  sku: string;
  name: string;
  description: string;
  category: string;
  basePrice: string;
  stock: number;
  salePrice: number;
}
