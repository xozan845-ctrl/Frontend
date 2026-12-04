import type { ResourceRow } from '../../models/resource-config.model';

export interface LoyaltyProgramState {
  program: ResourceRow | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}
