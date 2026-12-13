import type { Pack, Vertical } from '@domains/capabilities/public-api';

export interface CompanyBusinessesState {
  verticals: Vertical[];
  packs: Pack[];
  catalogLoading: boolean;
  saving: boolean;
  saveError: string | null;
}
