/** API pública del dominio de capacidades y packs (`R-CX-6`). */
export type {
  Capability,
  CapabilityManifest,
  CapabilityModel,
  PackManifest,
  TaxRegionManifest,
} from './models/capability-manifest.model';
export type {
  Pack,
  PackCapability,
  PackSelection,
  TaxRegion,
  Vertical,
} from './models/vertical-pack.model';
export {
  CAPABILITY_MANIFEST_REPOSITORY,
  type CapabilityManifestRepository,
} from './repositories/capability-manifest.repository';
export {
  VERTICAL_PACK_REPOSITORY,
  type VerticalPackRepository,
} from './repositories/vertical-pack.repository';
export { CapabilityManifestService } from './services/capability-manifest/capability-manifest.service';
export { VerticalPackService } from './services/vertical-pack/vertical-pack.service';
export { CapabilitiesStore } from './state/capabilities/capabilities.store';
export { adaptCapabilityManifestFromBackend } from './adapters/capability-manifest/capability-manifest.adapter';
export {
  adaptPackFromBackend,
  adaptPackListFromBackend,
  adaptTaxRegionFromBackend,
  adaptTaxRegionListFromBackend,
  adaptVerticalListFromBackend,
} from './adapters/vertical-pack/vertical-pack.adapter';
