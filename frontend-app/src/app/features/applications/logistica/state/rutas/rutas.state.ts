import type { Ruta } from '../../models/ruta.model';

export interface RutasState {
  routes: Ruta[];
  loading: boolean;
  error: string | null;
  selectedRouteId: string | null;
  /** Filtro por estado de la lista (`''` = todas). */
  statusFilter: string;
  /** Ruta con un cambio de estado en curso. */
  savingRouteId: string | null;
  /** Parada con un cambio en curso. */
  savingStopId: string | null;
  /** Alta de ruta en curso. */
  creatingRoute: boolean;
  /** Alta de parada en curso. */
  addingStop: boolean;
}
