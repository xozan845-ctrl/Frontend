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

/** Normaliza un negocio del selector (`GET /auth/negocios`). */
export function adaptBusinessFromBackend(raw: unknown): Business | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id', 'negocio_id', 'businessId']);
  if (!id) return null;
  const packVersion = number(record, ['pack_version', 'packVersion']);
  return {
    id,
    code: text(record, ['codigo', 'code'], id),
    name: text(record, ['nombre', 'name'], 'Negocio'),
    verticalId: text(record, ['vertical_id', 'verticalId']),
    ...(text(record, ['pack_codigo', 'packCode'])
      ? { packCode: text(record, ['pack_codigo', 'packCode']) }
      : {}),
    ...(packVersion !== undefined ? { packVersion } : {}),
    isDefault: record['es_predeterminado'] === true || record['isDefault'] === true,
  };
}

/** Normaliza `GET /auth/negocios` (array o envelope `{ data }`). */
export function adaptBusinessListFromBackend(raw: unknown): Business[] {
  const record = asRecord(raw);
  const data = record?.['data'] ?? raw;
  const list = Array.isArray(data) ? data : [];
  return list.map(adaptBusinessFromBackend).filter((item): item is Business => item !== null);
}
