import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ResumenLogistica } from '../models/reporte.model';

/** Puerto del resumen de reportes de logística (`/logistica/reportes`). */
export interface ReporteRepository {
  resumen(): Observable<ResumenLogistica>;
}

export const REPORTE_REPOSITORY = new InjectionToken<ReporteRepository>('ReporteRepository');
