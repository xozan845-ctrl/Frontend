import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { CambioZonaInput, NuevaZonaInput, Zona } from '../models/zona.model';

/** Puerto de zonas de cobertura logística (`/logistica/zonas`). */
export interface ZonaRepository {
  list(): Observable<Zona[]>;
  create(input: NuevaZonaInput): Observable<Zona>;
  update(id: string, input: CambioZonaInput): Observable<Zona>;
  remove(id: string): Observable<void>;
}

export const ZONA_REPOSITORY = new InjectionToken<ZonaRepository>('ZonaRepository');
