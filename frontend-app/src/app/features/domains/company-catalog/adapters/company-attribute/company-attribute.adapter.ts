import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type { BackendAttributeSchemaDTO } from '../../models/company-attribute.dto';
import {
  attributeFieldsFromSchema,
  attributeSchemaFromFields,
  type CompanyAttributeSchema,
  type CompanyAttributeSchemaFormValue,
} from '../../models/company-attribute.model';

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toCount(value: unknown, fallback = 1): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback;
}

function toType(value: unknown): 'producto' | 'servicio' {
  return value === 'servicio' ? 'servicio' : 'producto';
}

/** Normaliza `ItemSchemaResponseDto`; `null` sin id o categoría. */
export function adaptAttributeSchemaFromBackend(raw: unknown): CompanyAttributeSchema | null {
  const dto = unwrapApiSingleResponse<BackendAttributeSchemaDTO>(raw);
  if (!dto || typeof dto !== 'object') return null;
  const id = toText(dto.id);
  const category = toText(dto.categoria ?? dto.category);
  if (!id || !category) return null;
  const schema = dto.esquema ?? dto.schema ?? {};
  return {
    id,
    companyId: toText(dto.empresa_id ?? dto.empresaId),
    type: toType(dto.tipo ?? dto.type),
    category,
    fields: attributeFieldsFromSchema(schema),
    version: toCount(dto.version),
    active: dto.activo ?? dto.active ?? true,
  };
}

/** Normaliza una lista de esquemas. */
export function adaptAttributeSchemasFromBackend(response: unknown): CompanyAttributeSchema[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptAttributeSchemaFromBackend(raw))
    .filter((schema): schema is CompanyAttributeSchema => schema !== null);
}

/** Payload de creación de esquema. */
export function attributeSchemaToPayload(
  form: CompanyAttributeSchemaFormValue,
): Record<string, unknown> {
  return {
    tipo: form.type,
    categoria: form.category.trim(),
    esquema: attributeSchemaFromFields(form.fields),
  };
}
