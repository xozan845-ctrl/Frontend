import type { FormConfiguration, FormSchema, SchemaField } from './schema-form.model';
const identifier = /^[a-z][a-z0-9_]{0,39}$/;
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Objeto inválido');
  return value as Record<string, unknown>;
}
function closed(value: Record<string, unknown>, keys: readonly string[]): void {
  if (Object.keys(value).some((key) => !keys.includes(key)))
    throw new Error('Propiedad no soportada');
}
function label(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 120)
    throw new Error('Etiqueta inválida');
  return value;
}
function id(value: unknown): string {
  const result = label(value);
  if (!identifier.test(result) || ['constructor', 'prototype', '__proto__'].includes(result))
    throw new Error('Identificador inválido');
  return result;
}
function field(raw: unknown): SchemaField {
  const value = record(raw);
  closed(value, ['key', 'label', 'type', 'required', 'min', 'max', 'max_length', 'options']);
  const type = value['type'];
  if (
    type !== 'text' &&
    type !== 'number' &&
    type !== 'boolean' &&
    type !== 'date' &&
    type !== 'select'
  )
    throw new Error('Campo no soportado');
  if (value['required'] !== undefined && typeof value['required'] !== 'boolean')
    throw new Error('Validación inválida');
  const min = value['min'],
    max = value['max'],
    maxLength = value['max_length'];
  for (const limit of [min, max])
    if (
      limit !== undefined &&
      (type !== 'number' || typeof limit !== 'number' || !Number.isFinite(limit))
    )
      throw new Error('Límite inválido');
  if (typeof min === 'number' && typeof max === 'number' && min > max)
    throw new Error('Límites invertidos');
  if (
    maxLength !== undefined &&
    (type !== 'text' ||
      typeof maxLength !== 'number' ||
      !Number.isInteger(maxLength) ||
      maxLength < 1 ||
      maxLength > 10000)
  )
    throw new Error('Longitud inválida');
  let options: string[] | undefined;
  if (type === 'select') {
    if (
      !Array.isArray(value['options']) ||
      value['options'].length < 1 ||
      value['options'].length > 100
    )
      throw new Error('Opciones inválidas');
    options = value['options'].map(label);
    if (new Set(options).size !== options.length) throw new Error('Opciones duplicadas');
  } else if (value['options'] !== undefined) throw new Error('Opciones inesperadas');
  return {
    key: id(value['key']),
    label: label(value['label']),
    type,
    required: value['required'] === true,
    ...(typeof min === 'number' ? { min } : {}),
    ...(typeof max === 'number' ? { max } : {}),
    ...(typeof maxLength === 'number' ? { maxLength } : {}),
    ...(options ? { options } : {}),
  };
}
function form(raw: unknown): FormSchema {
  const value = record(raw);
  closed(value, ['id', 'feature_key', 'title', 'fields']);
  const featureKey = label(value['feature_key']);
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(featureKey))
    throw new Error('Feature inválida');
  if (!Array.isArray(value['fields']) || value['fields'].length > 50)
    throw new Error('Campos inválidos');
  const fields = value['fields'].map(field);
  if (new Set(fields.map((field) => field.key)).size !== fields.length)
    throw new Error('Campos duplicados');
  return { id: id(value['id']), title: label(value['title']), featureKey, fields };
}
/** Solo config.ui explícito y versionado; JSON libre nunca describe una pantalla. */
export function parseFormConfiguration(config: unknown): FormConfiguration {
  if (!config || typeof config !== 'object' || !Object.hasOwn(config, 'ui'))
    return { status: 'absent', forms: [] };
  try {
    const value = record(record(config)['ui']);
    if (value['schema_version'] !== 1) return { status: 'unsupported', forms: [] };
    closed(value, ['schema_version', 'forms']);
    if (!Array.isArray(value['forms']) || value['forms'].length > 20)
      throw new Error('Formularios inválidos');
    const forms = value['forms'].map(form);
    if (new Set(forms.map((form) => form.id)).size !== forms.length)
      throw new Error('Formularios duplicados');
    return { status: 'supported', forms };
  } catch {
    return { status: 'invalid', forms: [] };
  }
}
