import type { Pack, TaxRegion, Vertical } from '@domains/capabilities/public-api';
import type { Store } from '../../../shop/public-api';
import type { CatalogProductOption } from '../../models/store-wizard.model';

export interface StoreWizardState {
  step: number;
  loading: boolean;
  error: string | null;
  store: Store | null;
  catalog: CatalogProductOption[];
  catalogLoading: boolean;
  publishedCount: number;
  /** Catálogo de onboarding: vertical → pack → región. */
  verticals: Vertical[];
  packs: Pack[];
  regions: TaxRegion[];
  setupLoading: boolean;
}
