import type { CreateSupplierInput, Supplier } from '../../models/purchase.model';

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

/** Normaliza un `Registro` de proveedor de `/comercio/proveedores`. */
export function adaptSupplierFromBackend(raw: unknown): Supplier | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const id = toText(record['id']);
  const name = toText(record['name']);
  if (!id || !name) return null;
  return {
    id,
    name,
    ruc: toText(record['ruc']),
    phone: toText(record['phone']),
    email: toText(record['email']),
    address: toText(record['address']),
    createdAt: toText(record['createdAt']),
  };
}

/** Normaliza una lista de proveedores. */
export function adaptSuppliersFromBackend(response: unknown): Supplier[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptSupplierFromBackend(raw))
    .filter((supplier): supplier is Supplier => supplier !== null);
}

/** Payload de alta de proveedor. */
export function supplierToPayload(input: CreateSupplierInput): Record<string, unknown> {
  return {
    name: input.name.trim(),
    ruc: input.ruc?.trim() ?? '',
    phone: input.phone?.trim() ?? '',
    email: input.email?.trim() ?? '',
    address: input.address?.trim() ?? '',
  };
}
