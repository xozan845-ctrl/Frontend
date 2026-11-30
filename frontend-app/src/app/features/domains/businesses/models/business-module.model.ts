import type { BusinessManifest } from './business-manifest.model';

/** La feature y la capacidad deben proceder del mismo manifiesto validado. */
export function canUseBusinessFeature(
  manifest: BusinessManifest | null,
  featureKey: string,
  capabilityCode: string,
  permissions: readonly string[],
  permission?: string,
): boolean {
  return (
    !!manifest &&
    manifest.features.includes(featureKey) &&
    manifest.capabilities.some(
      (capability) =>
        capability.code === capabilityCode &&
        capability.active &&
        capability.features.includes(featureKey),
    ) &&
    (!permission || permissions.includes(permission))
  );
}
