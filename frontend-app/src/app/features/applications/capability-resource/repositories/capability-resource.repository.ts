import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type { ResourceRow } from '../models/resource-config.model';

/** Puerto HTTP genérico para las pantallas declarativas por capacidad. */
export interface CapabilityResourceRepository {
  list(endpoint: string): Observable<ResourceRow[]>;
  options(endpoint: string): Observable<ResourceRow[]>;
  create(endpoint: string, payload: Record<string, unknown>): Observable<ResourceRow>;
  action(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    payload?: Record<string, unknown>,
  ): Observable<unknown>;
}

export const CAPABILITY_RESOURCE_REPOSITORY = new InjectionToken<CapabilityResourceRepository>(
  'CapabilityResourceRepository',
);
