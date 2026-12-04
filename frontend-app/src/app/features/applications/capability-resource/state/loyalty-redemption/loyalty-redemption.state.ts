import type { ResourceRow } from '../../models/resource-config.model';

export interface LoyaltyRedemptionState {
  cards: ResourceRow[];
  rewards: ResourceRow[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  success: string | null;
}
