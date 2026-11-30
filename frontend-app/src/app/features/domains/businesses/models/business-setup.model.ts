import type { JsonValue } from './business-manifest.model';
export interface BusinessVertical {
  code: string;
  name: string;
  active: boolean;
}
export interface BusinessPack {
  code: string;
  version: number;
  verticalId: string;
  name: string;
  regions: readonly string[];
  config: JsonValue;
}
export interface CreateCompanyBusiness {
  name: string;
  slug: string;
  verticalId: string;
  packCode: string;
  packVersion: number;
  regionCode: string;
}
export interface BusinessSetupDraft {
  mode: 'company' | 'business';
  name: string;
  slug: string;
  code: string;
  regionCode: string;
}
