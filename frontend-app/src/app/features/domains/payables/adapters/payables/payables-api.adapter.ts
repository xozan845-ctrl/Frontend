import { unwrapApiListResponse } from '@core/models/api-response.dto';
import type {
  CreatePayablePayload,
  PayableRecord,
  PayableStatus,
} from '../../models/payables.model';

const STATUSES: readonly PayableStatus[] = ['pendiente', 'pagada'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toDate(value: unknown): string {
  const text = toText(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return '';
  const date = new Date(`${text}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : text;
}

function fromCents(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return 0;
  return Math.round(parsed) / 100;
}

function toCents(value: number): number {
  return Math.round(value * 100);
}

function isStatus(value: unknown): value is PayableStatus {
  return typeof value === 'string' && STATUSES.includes(value as PayableStatus);
}

/** Normaliza una cuenta por pagar de `/comercio/cuentas-por-pagar`. */
export function adaptPayableFromBackend(raw: unknown): PayableRecord | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const supplier = toText(raw['supplier']);
  const concept = toText(raw['concept']);
  const dueDate = toDate(raw['dueDate']);
  const amount = fromCents(raw['amountCents']);
  if (!id || !supplier || !concept || !dueDate || amount <= 0) return null;
  return {
    id,
    supplier,
    concept,
    dueDate,
    amount,
    status: isStatus(raw['status']) ? raw['status'] : 'pendiente',
    paidAt: toDate(raw['paidAt']),
  };
}

/** Normaliza una lista de cuentas por pagar. */
export function adaptPayablesFromBackend(response: unknown): PayableRecord[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptPayableFromBackend(raw))
    .filter((payable): payable is PayableRecord => payable !== null);
}

/** Payload de alta de cuenta por pagar. */
export function payableToPayload(payload: CreatePayablePayload): Record<string, unknown> {
  return {
    supplier: payload.supplier.trim(),
    concept: payload.concept.trim(),
    dueDate: payload.dueDate,
    amountCents: toCents(payload.amount),
  };
}
