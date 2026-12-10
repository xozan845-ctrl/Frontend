import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { FiscalConfig, FiscalConfigInput } from '../models/fiscal-config.model';

/** Contrato de configuración fiscal (`/finanzas/configuracion-fiscal`). */
export interface FiscalConfigRepository {
  get(): Observable<FiscalConfig>;
  save(input: FiscalConfigInput): Observable<FiscalConfig>;
}

export const FISCAL_CONFIG_REPOSITORY = new InjectionToken<FiscalConfigRepository>(
  'FISCAL_CONFIG_REPOSITORY',
);
