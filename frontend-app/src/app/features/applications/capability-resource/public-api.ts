/** API pública del feature de pantallas declarativas por capacidad. */
export { capabilityResourceRoute, capabilityResourceRoutes } from './capability-resource.routes';
export { CapabilityResourceStore } from './state/capability-resource/capability-resource.store';
export { CapabilityResourceService } from './services/capability-resource/capability-resource.service';
export {
  CAPABILITY_RESOURCE_REPOSITORY,
  type CapabilityResourceRepository,
} from './repositories/capability-resource.repository';
export {
  CAPABILITY_RESOURCES,
  capabilityResourceById,
  capabilityResourcesByFeature,
} from './constants/resource-configs';
export type {
  CapabilityResourceConfig,
  ResourceColumn,
  ResourceField,
  ResourceFieldType,
  ResourceOption,
  ResourceOptionsSource,
  ResourceRow,
  ResourceRowAction,
} from './models/resource-config.model';
