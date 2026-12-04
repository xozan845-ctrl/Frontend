import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type { Pack, TaxRegion, Vertical } from '../models/vertical-pack.model';

/** Puerto de catálogo de verticales, packs y regiones tributarias. */
export interface VerticalPackRepository {
  listVerticals(): Observable<Vertical[]>;
  listPacks(verticalCode?: string): Observable<Pack[]>;
  getPack(code: string, version: number): Observable<Pack | null>;
  listPackRegions(code: string, version: number): Observable<TaxRegion[]>;
}

export const VERTICAL_PACK_REPOSITORY = new InjectionToken<VerticalPackRepository>(
  'VerticalPackRepository',
);
