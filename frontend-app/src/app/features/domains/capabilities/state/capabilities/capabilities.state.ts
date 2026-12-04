import type { CapabilityManifest } from '../../models/capability-manifest.model';

export interface CapabilitiesState {
  manifest: CapabilityManifest | null;
  loading: boolean;
  error: string | null;
  /** Clave `empresa::negocio` del manifiesto cargado; evita recargas por navegación. */
  loadedKey: string | null;
}
