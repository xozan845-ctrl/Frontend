import type { ClientImportRow, ClientRecord, CreateClientPayload } from '../../models/client.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toIso(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return new Date().toISOString();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString();
}

/** Normaliza un cliente de `/comercio/clientes`. */
export function adaptClientFromBackend(raw: unknown): ClientRecord | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const name = toText(raw['name']);
  if (!id || !name) return null;
  const source = raw['source'];
  const record: ClientRecord = {
    id,
    name,
    phone: toText(raw['phone']),
    email: toText(raw['email']).toLowerCase(),
    company: toText(raw['company']),
    source: source === 'import' || source === 'order' ? source : 'manual',
    createdAt: toIso(raw['createdAt']),
  };
  const buyerId = toText(raw['buyerId']);
  if (buyerId) record.buyerId = buyerId;
  return record;
}

/** Normaliza una lista de clientes. */
export function adaptClientsFromBackend(response: unknown): ClientRecord[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptClientFromBackend(raw))
    .filter((client): client is ClientRecord => client !== null);
}

/** Payload de alta de cliente manual. */
export function clientToPayload(payload: CreateClientPayload): Record<string, unknown> {
  return {
    name: payload.name.trim(),
    phone: payload.phone?.trim() ?? '',
    email: payload.email?.trim().toLowerCase() ?? '',
    company: payload.company?.trim() ?? '',
    buyerId: payload.buyerId?.trim() ?? '',
    source: 'manual',
  };
}

/** Payload de importación masiva. */
export function clientsImportToPayload(rows: readonly ClientImportRow[]): Record<string, unknown> {
  return {
    clientes: rows.map((row) => ({
      name: row.name.trim(),
      phone: row.phone?.trim() ?? '',
      email: row.email?.trim().toLowerCase() ?? '',
      company: row.company?.trim() ?? '',
      buyerId: row.buyerId?.trim() ?? '',
    })),
  };
}
