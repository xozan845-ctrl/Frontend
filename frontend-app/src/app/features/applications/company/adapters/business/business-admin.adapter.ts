import type { Business } from '../../models/business.model';
import { adaptBusinessFromBackend } from './business.adapter';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(record: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value) return value;
  }
  return '';
}

/**
 * Normaliza un negocio de la administración (`GET/POST /empresas/:id/negocios`),
 * que añade nombres de vertical/pack, estado y fecha de archivado. Vive fuera
 * del adapter del selector para que ese código no entre en el bundle inicial.
 */
export function adaptBusinessAdminFromBackend(raw: unknown): Business | null {
  const base = adaptBusinessFromBackend(raw);
  if (!base) return null;
  const record = asRecord(raw);
  if (!record) return base;
  const verticalName = text(record, ['vertical_nombre', 'verticalName']);
  const packName = text(record, ['pack_nombre', 'packName']);
  const status = text(record, ['estado', 'status']);
  const archivedAt = text(record, ['archivado_en', 'archivedAt']);
  return {
    ...base,
    ...(verticalName ? { verticalName } : {}),
    ...(packName ? { packName } : {}),
    ...(status ? { status } : {}),
    ...(archivedAt ? { archivedAt } : {}),
  };
}

/** Normaliza la lista administrativa (array o envelope `{ data }`). */
export function adaptBusinessAdminListFromBackend(raw: unknown): Business[] {
  const record = asRecord(raw);
  const data = record?.['data'] ?? raw;
  const list = Array.isArray(data) ? data : [];
  return list.map(adaptBusinessAdminFromBackend).filter((item): item is Business => item !== null);
}
