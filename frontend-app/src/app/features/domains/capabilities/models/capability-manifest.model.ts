/**
 * Manifiesto efectivo de una empresa/negocio (`GET /empresas/:id/features`).
 *
 * El backend es la autoridad: combina vertical, pack, región tributaria y
 * capacidades activas en una lista estable de `features`. El frontend solo
 * compone pantallas a partir de esa lista; nunca deduce capacidades por rol.
 */
export interface CapabilityModel {
  code: string;
  name: string;
  description: string;
  config: Record<string, unknown>;
}

export interface Capability {
  code: string;
  name: string;
  module: string;
  active: boolean;
  config: Record<string, unknown>;
  features: string[];
}

export interface PackManifest {
  code: string;
  version: number;
  name: string;
  config: Record<string, unknown>;
}

export interface TaxRegionManifest {
  code: string;
  name: string;
  countryIso: string;
  currency: string;
  currencyIso: string;
  symbol: string;
  locale: string;
  timezone: string;
  vatRate: number;
  document: Record<string, unknown>;
  features: string[];
}

export interface CapabilityManifest {
  companyId: string;
  businessId?: string;
  verticalId?: string;
  pack?: PackManifest;
  region?: TaxRegionManifest;
  models: CapabilityModel[];
  capabilities: Capability[];
  /** Lista plana y deduplicada de features observables por el cliente. */
  features: string[];
}
