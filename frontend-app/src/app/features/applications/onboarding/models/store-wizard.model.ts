/** Paso del asistente de creación de tienda. */
export interface WizardStep {
  id: number;
  label: string;
}

/** Pasos del canal: 1 Tienda · 2 Productos · 3 Listo. */
export const WIZARD_STEPS: readonly WizardStep[] = [
  { id: 1, label: 'Tienda' },
  { id: 2, label: 'Productos' },
  { id: 3, label: 'Listo' },
];

/** Opción del catálogo global para publicar como oferta (`GET /catalog/productos`). */
export interface CatalogProductOption {
  id: string;
  name: string;
  sku: string;
}

/** Datos del formulario de creación de tienda (`POST /vendedores/tienda`). */
export interface StoreDraft {
  name: string;
  description: string;
}

/** Oferta a publicar (`POST /vendedores/productos`): margen en enteros 0–90. */
export interface OfferDraft {
  productId: string;
  margin: number;
}

/** Producto maestro que el empresario crea durante el onboarding. */
export interface CreateStoreProductDraft {
  sku: string;
  name: string;
  description: string;
  category: string;
  basePrice: string;
  stock: number;
  margin: number;
}
