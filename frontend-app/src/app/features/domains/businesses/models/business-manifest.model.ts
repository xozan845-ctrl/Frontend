export type JsonValue =
  null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

export interface BusinessCapability {
  code: string;
  name: string;
  module: string;
  active: boolean;
  config: JsonValue;
  features: readonly string[];
}

export interface BusinessManifest {
  companyId: string;
  businessId: string | null;
  verticalId: string | null;
  pack: { code: string; version: number; name: string; config: JsonValue } | null;
  models: readonly { code: string; name: string; description: string; config: JsonValue }[];
  capabilities: readonly BusinessCapability[];
  features: readonly string[];
  region: {
    code: string;
    name: string;
    countryIso: string;
    currency: string;
    currencyIso: string;
    currencySymbol: string;
    locale: string;
    timeZone: string;
    vatRate: number;
    fiscalDocument: JsonValue;
    features: readonly string[];
  } | null;
}
