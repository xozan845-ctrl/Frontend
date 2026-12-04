import type { ResourceRow } from '../../models/resource-config.model';

export interface ClinicalRecordsState {
  partes: ResourceRow[];
  records: ResourceRow[];
  schemas: ResourceRow[];
  selectedParteId: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}
