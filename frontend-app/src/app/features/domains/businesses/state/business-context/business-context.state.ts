import type { Business } from '../../models/business.model';
import type { BusinessManifest } from '../../models/business-manifest.model';

export interface BusinessContextState {
  availableBusinesses: Business[];
  activeBusiness: Business | null;
  manifest: BusinessManifest | null;
  loading: boolean;
  selecting: boolean;
  error: string | null;
}
