/** Tipo de dato admitido por un atributo dinámico. */
export type CompanyAttributeType = 'string' | 'number' | 'boolean' | 'select';

/** Campo editable de un esquema de atributos. */
export interface CompanyAttributeField {
  key: string;
  label: string;
  type: CompanyAttributeType;
  options: string[];
  required: boolean;
}

/** Esquema de atributos por tipo y categoría. */
export interface CompanyAttributeSchema {
  id: string;
  companyId: string;
  type: 'producto' | 'servicio';
  category: string;
  fields: CompanyAttributeField[];
  version: number;
  active: boolean;
}

/** Datos editables de un esquema. */
export interface CompanyAttributeSchemaFormValue {
  type: 'producto' | 'servicio';
  category: string;
  fields: CompanyAttributeField[];
}

/** JSON Schema mínimo aceptado por el backend. */
export interface CompanyAttributeJsonSchema {
  type: 'object';
  properties: Record<
    string,
    {
      type: 'string' | 'number' | 'boolean';
      title?: string;
      enum?: string[];
    }
  >;
  required?: string[];
}

/** Valores de atributos de un producto. */
export type CompanyAttributeValues = Record<string, string | number | boolean>;

/** Convierte el JSON Schema del backend a campos editables. */
export function attributeFieldsFromSchema(schema: unknown): CompanyAttributeField[] {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return [];
  const record = schema as Record<string, unknown>;
  const properties =
    record['properties'] && typeof record['properties'] === 'object'
      ? (record['properties'] as Record<string, unknown>)
      : {};
  const required = Array.isArray(record['required'])
    ? record['required'].filter((value): value is string => typeof value === 'string')
    : [];
  return Object.entries(properties)
    .map(([key, raw]) => {
      const property =
        raw && typeof raw === 'object' && !Array.isArray(raw)
          ? (raw as Record<string, unknown>)
          : {};
      const options = Array.isArray(property['enum'])
        ? property['enum'].filter((value): value is string => typeof value === 'string')
        : [];
      const type: CompanyAttributeType =
        options.length > 0
          ? 'select'
          : property['type'] === 'number'
            ? 'number'
            : property['type'] === 'boolean'
              ? 'boolean'
              : 'string';
      return {
        key,
        label: typeof property['title'] === 'string' ? property['title'] : key,
        type,
        options,
        required: required.includes(key),
      };
    })
    .filter((field) => field.key.length > 0);
}

/** Convierte campos editables al JSON Schema que persiste el backend. */
export function attributeSchemaFromFields(
  fields: readonly CompanyAttributeField[],
): CompanyAttributeJsonSchema {
  const properties: CompanyAttributeJsonSchema['properties'] = {};
  const required: string[] = [];
  for (const field of fields) {
    const key = field.key.trim();
    if (!key) continue;
    properties[key] = {
      type: field.type === 'number' || field.type === 'boolean' ? field.type : 'string',
      title: field.label.trim() || key,
      ...(field.type === 'select' && field.options.length > 0
        ? { enum: field.options.map((option) => option.trim()).filter(Boolean) }
        : {}),
    };
    if (field.required) required.push(key);
  }
  return { type: 'object', properties, ...(required.length > 0 ? { required } : {}) };
}

/** Valida un esquema antes de enviarlo; `null` si es válido. */
export function validateCompanyAttributeSchema(
  form: CompanyAttributeSchemaFormValue,
): string | null {
  if (!form.category.trim()) return 'Indica la categoría del esquema.';
  if (form.fields.length === 0) return 'Agrega al menos un atributo.';
  const keys = new Set<string>();
  for (const field of form.fields) {
    const key = field.key.trim();
    if (!/^[A-Za-z][A-Za-z0-9_]{1,39}$/.test(key)) {
      return `La clave "${key || 'vacía'}" debe empezar con letra y usar letras, números o guion bajo.`;
    }
    if (keys.has(key)) return `La clave "${key}" está repetida.`;
    keys.add(key);
    if (field.type === 'select' && field.options.filter((option) => option.trim()).length === 0) {
      return `El atributo "${key}" necesita al menos una opción.`;
    }
  }
  return null;
}
