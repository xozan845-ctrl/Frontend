/** Fila genérica devuelta por un endpoint de capacidad. */
export type ResourceRow = Record<string, unknown>;

/** Tipos de campo que el formulario dinámico sabe pintar. */
export type ResourceFieldType =
  'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'select' | 'checkbox' | 'json';

/** Opción estática de un select. */
export interface ResourceOption {
  value: string | number;
  label: string;
}

/** Fuente remota de opciones (p. ej. recursos, partes, items). */
export interface ResourceOptionsSource {
  /** Endpoint relativo a `environment.apiUrl`; admite `{empresaId}`. */
  endpoint: string;
  /** Ruta al valor dentro de la fila (por defecto `id`). */
  valuePath?: string;
  /** Ruta a la etiqueta dentro de la fila (por defecto `nombre`). */
  labelPath?: string;
}

/** Campo del formulario de alta. */
export interface ResourceField {
  key: string;
  label: string;
  type: ResourceFieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: readonly ResourceOption[];
  optionsSource?: ResourceOptionsSource;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: string | number | boolean;
}

/** Columna de la tabla. */
export interface ResourceColumn {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime' | 'money' | 'badge';
  empty?: string;
}

/** Acción por fila (cancelar, finalizar, pausar, etc.). */
export interface ResourceRowAction {
  key: string;
  label: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  /** Ruta relativa con `{id}`; admite `{empresaId}`. */
  path: string;
  confirm?: string;
  payload?: Record<string, unknown>;
  /** Campos que se piden antes de ejecutar la acción. */
  fields?: readonly ResourceField[];
  /** Claves de la fila que se copian al payload de la acción. */
  mergeRow?: readonly string[];
}

/** Configuración declarativa de una pantalla de capacidad. */
export interface CapabilityResourceConfig {
  id: string;
  title: string;
  description: string;
  /** Feature que habilita la pantalla. */
  feature: string;
  endpoint: string;
  /** Endpoint de alta cuando difiere del listado (p. ej. cotizaciones). */
  createEndpoint?: string;
  /** Campos fijos que se añaden al payload de alta. */
  defaultPayload?: Record<string, unknown>;
  /** Habilita edición inline con PATCH `${endpoint}/{id}`. */
  editable?: boolean;
  columns: readonly ResourceColumn[];
  fields: readonly ResourceField[];
  actions?: readonly ResourceRowAction[];
  createLabel?: string;
  emptyMessage?: string;
  /** `true` cuando el endpoint devuelve un objeto único en vez de una lista. */
  single?: boolean;
}
