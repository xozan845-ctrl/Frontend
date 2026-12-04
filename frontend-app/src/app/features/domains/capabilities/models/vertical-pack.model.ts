/** Vertical operativa configurable (`GET /packs/verticales`). */
export interface Vertical {
  code: string;
  name: string;
  operationModel: string;
  active: boolean;
}

/** Capacidad declarada por un pack versionado. */
export interface PackCapability {
  code: string;
  name: string;
  module: string;
  active: boolean;
  config: Record<string, unknown>;
  features: string[];
}

/** Región tributaria admitida por un pack. */
export interface TaxRegion {
  code: string;
  name: string;
  countryIso: string;
  currency: string;
  currencyIso: string;
  symbol: string;
  locale: string;
  timezone: string;
  vatRate: number;
  irRate: number;
  filingPeriodicity: string;
  document: Record<string, unknown>;
  profile: Record<string, unknown>;
  laws: Record<string, unknown>;
  validFrom?: string;
  isDefault: boolean;
}

/** Pack versionado (`GET /packs/:codigo/:version`). */
export interface Pack {
  code: string;
  version: number;
  verticalCode: string;
  name: string;
  description: string;
  config: Record<string, unknown>;
  capabilities: PackCapability[];
  regions: TaxRegion[];
}

/** Selección del onboarding: vertical → pack → región. */
export interface PackSelection {
  vertical: Vertical;
  pack: Pack;
  region: TaxRegion;
}
