import type { Business } from '../../models/business.model';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(record: Record<string, unknown>, keys: readonly string[], fallback = ''): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value) return value;
  }
  return fallback;
}

function number(record: Record<string, unknown>, keys: readonly string[]): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

/** Normaliza un negocio de `/auth/negocios` o `/empresas/:id/negocios`. */
export function adaptBusinessFromBackend(raw: unknown): Business | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id', 'negocio_id', 'businessId']);
  if (!id) return null;
  const packVersion = number(record, ['pack_version', 'packVersion']);
  const verticalName = text(record, ['vertical_nombre', 'verticalName']);
  const packName = text(record, ['pack_nombre', 'packName']);
  const status = text(record, ['estado', 'status']);
  const archivedAt = text(record, ['archivado_en', 'archivedAt']);
  return {
    id,
    code: text(record, ['codigo', 'code'], id),
    name: text(record, ['nombre', 'name'], 'Negocio'),
    verticalId: text(record, ['vertical_id', 'verticalId']),
    ...(verticalName ? { verticalName } : {}),
    ...(text(record, ['pack_codigo', 'packCode'])
      ? { packCode: text(record, ['pack_codigo', 'packCode']) }
      : {}),
    ...(packVersion !== undefined ? { packVersion } : {}),
    ...(packName ? { packName } : {}),
    isDefault: record['es_predeterminado'] === true || record['isDefault'] === true,
    ...(status ? { status } : {}),
    ...(archivedAt ? { archivedAt } : {}),
  };
}

/** Normaliza `GET /auth/negocios` o `/empresas/:id/negocios` (array o envelope). */
export function adaptBusinessListFromBackend(raw: unknown): Business[] {
  const record = asRecord(raw);
  const data = record?.['data'] ?? raw;
  const list = Array.isArray(data) ? data : [];
  return list.map(adaptBusinessFromBackend).filter((item): item is Business => item !== null);
}
