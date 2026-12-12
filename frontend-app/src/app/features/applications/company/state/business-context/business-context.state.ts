import type { Business } from '../../models/business.model';

export interface BusinessContextState {
  businesses: Business[];
  loading: boolean;
  error: string | null;
}
