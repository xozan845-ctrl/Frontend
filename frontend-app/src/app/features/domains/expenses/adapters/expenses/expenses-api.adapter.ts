import { unwrapApiListResponse } from '@core/models/api-response.dto';
import type {
  CreateExpensePayload,
  ExpensePaymentMethod,
  ExpenseRecord,
  ExpenseStatus,
  ExpenseType,
} from '../../models/expense.model';

const TYPES: readonly ExpenseType[] = ['inmediato', 'programado', 'recurrente'];
const STATUSES: readonly ExpenseStatus[] = ['pendiente', 'pagado', 'cancelado'];
const PAYMENT_METHODS: readonly ExpensePaymentMethod[] = [
  'efectivo',
  'tarjeta',
  'transferencia',
  'credito',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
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

function isType(value: unknown): value is ExpenseType {
  return typeof value === 'string' && TYPES.includes(value as ExpenseType);
}

function isStatus(value: unknown): value is ExpenseStatus {
  return typeof value === 'string' && STATUSES.includes(value as ExpenseStatus);
}

function isPaymentMethod(value: unknown): value is ExpensePaymentMethod {
  return typeof value === 'string' && PAYMENT_METHODS.includes(value as ExpensePaymentMethod);
}

/** Normaliza un gasto de `/comercio/gastos` (montos en centavos). */
export function adaptExpenseFromBackend(raw: unknown): ExpenseRecord | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const concept = toText(raw['concept']);
  const date = toDate(raw['date']);
  const amount = fromCents(raw['amountCents']);
  if (!id || !concept || !date || amount <= 0) return null;
  return {
    id,
    date,
    concept,
    category: toText(raw['category'], 'otros'),
    type: isType(raw['type']) ? raw['type'] : 'inmediato',
    amount,
    paymentMethod: isPaymentMethod(raw['paymentMethod']) ? raw['paymentMethod'] : 'efectivo',
    status: isStatus(raw['status']) ? raw['status'] : 'pendiente',
    includesVat: raw['includesVat'] === true,
    irRetention: fromCents(raw['irRetentionCents']),
    beneficiary: toText(raw['beneficiary']),
    notes: toText(raw['notes']),
    scheduledFor: toDate(raw['scheduledFor']),
    recurrence: toText(raw['recurrence']),
    createdAt: toText(raw['createdAt']) || `${date}T12:00:00.000Z`,
  };
}

/** Normaliza una lista de gastos. */
export function adaptExpensesFromBackend(response: unknown): ExpenseRecord[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptExpenseFromBackend(raw))
    .filter((expense): expense is ExpenseRecord => expense !== null);
}

/** Payload de alta o edición de gasto. */
export function expenseToPayload(payload: CreateExpensePayload): Record<string, unknown> {
  return {
    date: payload.date,
    concept: payload.concept.trim(),
    category: payload.category.trim(),
    type: payload.type,
    amountCents: toCents(payload.amount),
    paymentMethod: payload.paymentMethod,
    includesVat: payload.includesVat === true,
    irRetentionCents: toCents(payload.irRetention),
    beneficiary: payload.beneficiary?.trim() ?? '',
    notes: payload.notes?.trim() ?? '',
    scheduledFor: payload.scheduledFor?.trim() ?? '',
    recurrence: payload.recurrence?.trim() ?? '',
  };
}
