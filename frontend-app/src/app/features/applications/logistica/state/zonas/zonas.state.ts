import type { Zona, ZonaStatusFilter } from '../../models/zona.model';

export interface ZonasState {
  zonas: Zona[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  actionError: string | null;
  query: string;
  statusFilter: ZonaStatusFilter;
  selectedZonaId: string | null;
}
