import type { ResourceRow } from '../../models/resource-config.model';

export interface CapabilityResourceState {
  rows: ResourceRow[];
  options: Record<string, ResourceRow[]>;
  loading: boolean;
  saving: boolean;
  error: string | null;
  loadedConfigId: string | null;
}
