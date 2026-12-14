/** Superficies de trabajo conocidas por el registro de módulos. */
export type WorkspaceScope = 'platform' | 'company' | 'store' | 'logistics';

/** Sección visual del sidebar de un workspace. */
export type CapabilityModuleSection =
  'operacion' | 'administracion' | 'finanzas' | 'analisis' | 'footer';

/** Estado de implementación del módulo. */
export type CapabilityModuleStatus = 'ready' | 'soon';

/** Feature(s) del manifiesto que habilitan el módulo. */
export type CapabilityModuleFeatures = string | readonly string[];

/** Entrada del registro de módulos de un workspace. */
export interface CapabilityModule {
  id: string;
  label: string;
  icon: string;
  link: string;
  /** Ruta relativa para shells que resuelven el contexto (p. ej. logística). */
  path?: string;
  testId: string;
  workspace: WorkspaceScope;
  /** Alcance dentro de empresa: transversal (`company`) u operativo (`business`). */
  scope?: 'company' | 'business';
  section: CapabilityModuleSection;
  /** Permiso requerido; la sesión lo evalúa al construir la navegación. */
  permission?: string;
  /**
   * Feature(s) del manifiesto que deben estar activas. Si se omite, el módulo
   * es baseline (dashboard, configuración) y solo lo filtra el permiso.
   */
  features?: CapabilityModuleFeatures;
  /** `any` (por defecto) o `all` cuando se declaran varias features. */
  featureMode?: 'any' | 'all';
  status: CapabilityModuleStatus;
  /** Marca el enlace activo solo en coincidencia exacta (p. ej. dashboard). */
  exact?: boolean;
}

/** Normaliza la declaración de features de un módulo a una lista. */
export function moduleFeatureList(module: CapabilityModule): string[] {
  if (!module.features) return [];
  return typeof module.features === 'string' ? [module.features] : [...module.features];
}

/** Grupo de módulos listo para pintar en un sidebar. */
export interface CapabilityModuleGroup {
  section: CapabilityModuleSection;
  label: string;
  items: readonly CapabilityModule[];
}
