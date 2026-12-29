import { unwrapApiListResponse } from '@core/models/api-response.dto';
import type {
  CashClosure,
  CashCurrency,
  CashMovement,
  CashMovementCategory,
  CashMovementSource,
  CashMovementStatus,
  CashMovementType,
  CashPaymentMethod,
  CashTransfer,
  CashTransferAccountKind,
  CashTransferStatus,
  CreateCashClosurePayload,
  CreateCashMovementPayload,
  CreateCashPaymentMethodPayload,
  CreateCashTransferPayload,
  CreatePettyCashMovementPayload,
  PettyCashFund,
  PettyCashMovement,
  PettyCashMovementType,
} from '../../models/finance.model';

const MOVEMENT_TYPES: readonly CashMovementType[] = ['ingreso', 'egreso'];
const CATEGORIES: readonly CashMovementCategory[] = [
  'venta',
  'compra',
  'gasto',
  'aporte',
  'retiro',
  'ajuste',
  'transferencia',
  'otro',
];
const SOURCES: readonly CashMovementSource[] = [
  'venta',
  'compra',
  'gasto',
  'manual',
  'transferencia',
  'ajuste',
];
const ACCOUNT_KINDS: readonly CashTransferAccountKind[] = ['cash', 'bank'];
const PETTY_TYPES: readonly PettyCashMovementType[] = ['reposicion', 'gasto'];
const TRANSFER_STATUSES: readonly CashTransferStatus[] = ['completado', 'anulado'];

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

function toCents(value: number | undefined): number {
  return Math.round((value ?? 0) * 100);
}

function includes<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && values.includes(value as T);
}

function adaptList<T>(response: unknown, adapt: (raw: Record<string, unknown>) => T | null): T[] {
  return unwrapApiListResponse<unknown>(response)
    .map((item) => (isRecord(item) ? adapt(item) : null))
    .filter((item): item is T => item !== null);
}

/** Normaliza un movimiento de caja de `/comercio/caja/movimientos`. */
export function adaptCashMovementFromBackend(raw: unknown): CashMovement | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const date = toDate(raw['date']);
  const concept = toText(raw['concept']);
  const amount = fromCents(raw['amountCents']);
  if (!id || !date || !concept || amount <= 0) return null;
  const currency: CashCurrency = raw['currency'] === 'USD' ? 'USD' : 'NIO';
  const status: CashMovementStatus = raw['status'] === 'anulado' ? 'anulado' : 'completado';
  return {
    id,
    date,
    createdAt: toText(raw['createdAt']) || `${date}T12:00:00.000Z`,
    type: includes(MOVEMENT_TYPES, raw['type']) ? raw['type'] : 'ingreso',
    concept,
    amount,
    currency,
    originalAmount: fromCents(raw['originalAmountCents']) || amount,
    exchangeRate: Number(raw['exchangeRate']) || 1,
    paymentMethod: toText(raw['paymentMethod'], 'efectivo'),
    category: includes(CATEGORIES, raw['category']) ? raw['category'] : 'otro',
    source: includes(SOURCES, raw['source']) ? raw['source'] : 'manual',
    status,
    reference: toText(raw['reference']),
    observations: toText(raw['observations']),
    transferId: toText(raw['transferId']) || undefined,
  };
}

export function adaptCashMovementsFromBackend(response: unknown): CashMovement[] {
  return adaptList(response, adaptCashMovementFromBackend);
}

/** Normaliza un método de pago de `/comercio/caja/metodos-pago`. */
export function adaptPaymentMethodFromBackend(raw: unknown): CashPaymentMethod | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const name = toText(raw['name']);
  if (!id || !name) return null;
  return {
    id,
    name,
    kind: toText(raw['kind'], 'otro'),
    icon: toText(raw['icon'], 'payments'),
    active: raw['active'] !== false,
    createdAt: toText(raw['createdAt']) || new Date(0).toISOString(),
  };
}

export function adaptPaymentMethodsFromBackend(response: unknown): CashPaymentMethod[] {
  return adaptList(response, adaptPaymentMethodFromBackend);
}

/** Normaliza un cierre de caja de `/comercio/caja/cierres`. */
export function adaptCashClosureFromBackend(raw: unknown): CashClosure | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const date = toDate(raw['date']);
  if (!id || !date) return null;
  return {
    id,
    date,
    openingBalance: fromCents(raw['openingBalanceCents']),
    income: fromCents(raw['incomeCents']),
    expense: fromCents(raw['expenseCents']),
    expectedBalance: fromCents(raw['expectedBalanceCents']),
    countedBalance: fromCents(raw['countedBalanceCents']),
    difference: fromCents(raw['differenceCents']),
    movementsCount: Number(raw['movementsCount']) || 0,
    notes: toText(raw['notes']),
    closedAt: toText(raw['closedAt']) || `${date}T12:00:00.000Z`,
  };
}

export function adaptCashClosuresFromBackend(response: unknown): CashClosure[] {
  return adaptList(response, adaptCashClosureFromBackend);
}

/** Normaliza el fondo de caja chica. */
export function adaptPettyFundFromBackend(raw: unknown): PettyCashFund | null {
  if (!isRecord(raw)) return null;
  return {
    amount: fromCents(raw['amountCents']),
    responsible: toText(raw['responsible']),
    updatedAt: toText(raw['updatedAt']) || new Date().toISOString(),
  };
}

/** Normaliza un movimiento de caja chica. */
export function adaptPettyMovementFromBackend(raw: unknown): PettyCashMovement | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const date = toDate(raw['date']);
  const concept = toText(raw['concept']);
  const amount = fromCents(raw['amountCents']);
  if (!id || !date || !concept || amount <= 0) return null;
  return {
    id,
    date,
    type: includes(PETTY_TYPES, raw['type']) ? raw['type'] : 'gasto',
    concept,
    amount,
    createdAt: toText(raw['createdAt']) || `${date}T12:00:00.000Z`,
  };
}

export function adaptPettyMovementsFromBackend(response: unknown): PettyCashMovement[] {
  return adaptList(response, adaptPettyMovementFromBackend).sort((a, b) =>
    `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`),
  );
}

/** Normaliza una transferencia interna de `/comercio/caja/transferencias`. */
export function adaptCashTransferFromBackend(raw: unknown): CashTransfer | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const date = toDate(raw['date']);
  const amount = fromCents(raw['amountCents']);
  if (!id || !date || amount <= 0) return null;
  if (!includes(ACCOUNT_KINDS, raw['fromKind']) || !includes(ACCOUNT_KINDS, raw['toKind'])) {
    return null;
  }
  return {
    id,
    date,
    fromId: toText(raw['fromId']),
    fromLabel: toText(raw['fromLabel']),
    fromKind: raw['fromKind'],
    toId: toText(raw['toId']),
    toLabel: toText(raw['toLabel']),
    toKind: raw['toKind'],
    amount,
    concept: toText(raw['concept'], 'Transferencia interna'),
    notes: toText(raw['notes']),
    status: includes(TRANSFER_STATUSES, raw['status']) ? raw['status'] : 'completado',
    createdAt: toText(raw['createdAt']) || `${date}T12:00:00.000Z`,
  };
}

export function adaptCashTransfersFromBackend(response: unknown): CashTransfer[] {
  return adaptList(response, adaptCashTransferFromBackend);
}

/** Payload de movimiento de caja. */
export function cashMovementToPayload(payload: CreateCashMovementPayload): Record<string, unknown> {
  return {
    date: payload.date,
    type: payload.type,
    concept: payload.concept.trim(),
    amountCents: toCents(payload.amount),
    paymentMethod: payload.paymentMethod,
    category: payload.category ?? (payload.type === 'ingreso' ? 'aporte' : 'gasto'),
    currency: payload.currency ?? 'NIO',
    originalAmountCents: toCents(payload.originalAmount ?? payload.amount),
    exchangeRate: payload.exchangeRate ?? 1,
    reference: payload.reference ?? '',
    observations: payload.observations ?? '',
    source: payload.source ?? 'manual',
  };
}

/** Payload de método de pago. */
export function paymentMethodToPayload(
  payload: CreateCashPaymentMethodPayload,
): Record<string, unknown> {
  return {
    name: payload.name.trim(),
    kind: payload.kind || 'otro',
    icon: payload.icon ?? '',
    active: true,
  };
}

/** Payload de cierre de caja. */
export function cashClosureToPayload(payload: CreateCashClosurePayload): Record<string, unknown> {
  return {
    date: payload.date,
    countedBalanceCents: toCents(payload.countedBalance),
    notes: payload.notes ?? '',
  };
}

/** Payload del fondo de caja chica. */
export function pettyFundToPayload(amount: number, responsible: string): Record<string, unknown> {
  return { amountCents: toCents(amount), responsible: responsible.trim() };
}

/** Payload de movimiento de caja chica. */
export function pettyMovementToPayload(
  payload: CreatePettyCashMovementPayload,
): Record<string, unknown> {
  return {
    date: payload.date,
    type: payload.type,
    concept: payload.concept.trim(),
    amountCents: toCents(payload.amount),
  };
}

/** Payload de transferencia interna. */
export function cashTransferToPayload(payload: CreateCashTransferPayload): Record<string, unknown> {
  return {
    date: payload.date,
    fromId: payload.fromId,
    fromLabel: payload.fromLabel,
    fromKind: payload.fromKind,
    toId: payload.toId,
    toLabel: payload.toLabel,
    toKind: payload.toKind,
    amountCents: toCents(payload.amount),
    concept: payload.concept.trim(),
    notes: payload.notes ?? '',
  };
}
