import type { ResumenLogistica } from '../../models/reporte.model';

export interface ReportesState {
  resumen: ResumenLogistica | null;
  loading: boolean;
  error: string | null;
}
