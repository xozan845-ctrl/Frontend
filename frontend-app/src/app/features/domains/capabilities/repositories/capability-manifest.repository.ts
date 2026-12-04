import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type { CapabilityManifest } from '../models/capability-manifest.model';

/** Puerto del manifiesto efectivo de capacidades/features. */
export interface CapabilityManifestRepository {
  /**
   * Manifiesto de la empresa o, si se indica `businessId`, del negocio activo.
   * `null` cuando el backend no puede resolver el manifiesto.
   */
  get(companyId: string, businessId?: string): Observable<CapabilityManifest | null>;
}

export const CAPABILITY_MANIFEST_REPOSITORY = new InjectionToken<CapabilityManifestRepository>(
  'CapabilityManifestRepository',
);
