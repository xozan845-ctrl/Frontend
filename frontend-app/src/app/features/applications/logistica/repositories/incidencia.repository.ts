import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { FieldIncident } from '../models/incidencia.model';

/** Cambios admitidos por `PATCH /field/incidencias/:id`. */
export interface IncidenciaChanges {
  status?: string;
  resolution?: string;
  personalId?: string;
  vehicleId?: string;
  routeId?: string;
}

/** Datos para reportar una incidencia (`POST /field/incidencias`). */
export interface NuevaIncidencia {
  type: string;
  description: string;
  personalId?: string;
  vehicleId?: string;
  routeId?: string;
}

/** Puerto de incidencias de logística de campo (`/field/incidencias`). */
export interface IncidenciaRepository {
  list(): Observable<FieldIncident[]>;
  create(input: NuevaIncidencia): Observable<FieldIncident>;
  update(id: string, changes: IncidenciaChanges): Observable<FieldIncident>;
}

export const INCIDENCIA_REPOSITORY = new InjectionToken<IncidenciaRepository>(
  'IncidenciaRepository',
);
