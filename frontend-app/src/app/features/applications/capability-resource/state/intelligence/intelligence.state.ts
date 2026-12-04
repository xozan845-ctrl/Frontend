import type { ResourceRow } from '../../models/resource-config.model';

export interface IntelligencePanel {
  key: string;
  label: string;
  rows: ResourceRow[];
}

export interface IntelligenceState {
  panels: IntelligencePanel[];
  loading: boolean;
  error: string | null;
}
