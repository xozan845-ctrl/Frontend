import type { Pack, Vertical } from '@domains/capabilities/public-api';
import type { Business } from '../../models/business.model';

export interface BusinessContextState {
  businesses: Business[];
  verticals: Vertical[];
  packs: Pack[];
  loading: boolean;
  catalogLoading: boolean;
  saving: boolean;
  error: string | null;
  saveError: string | null;
}
