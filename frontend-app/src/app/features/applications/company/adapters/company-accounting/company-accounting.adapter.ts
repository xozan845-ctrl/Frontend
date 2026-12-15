import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  JournalLine,
  LedgerAccount,
  LedgerBook,
  LedgerMovement,
  ProjectionSummary,
} from '../../models/company-accounting.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Desempaqueta el envelope público `{ data, meta }` (R-C-1). */
function unwrapData(value: unknown): unknown {
  if (!isRecord(value) || !('data' in value)) return value;
  return value['data'];
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0;
}

function fromCents(value: unknown): number {
  return Math.round(toNumber(value)) / 100;
}

export function adaptAccountFromBackend(raw: unknown): LedgerAccount | null {
  const record = unwrapData(raw);
  if (!isRecord(record)) return null;
  const code = toText(record['codigo']);
  const name = toText(record['nombre']);
  if (!code || !name) return null;
  return {
    code,
    name,
    type: toText(record['tipo']),
    nature: toText(record['naturaleza']),
    level: toNumber(record['nivel']),
    status: toText(record['estado'], 'activa'),
  };
}

export function adaptAccountsFromBackend(response: unknown): LedgerAccount[] {
  const list = unwrapData(response);
  if (!Array.isArray(list)) return [];
  return list
    .map((raw) => adaptAccountFromBackend(raw))
    .filter((item): item is LedgerAccount => item !== null);
}

function adaptJournalLine(raw: unknown): JournalLine | null {
  if (!isRecord(raw)) return null;
  const accountCode = toText(raw['cuenta_codigo']);
  if (!accountCode) return null;
  return {
    accountCode,
    debit: fromCents(raw['debe_cents']),
    credit: fromCents(raw['haber_cents']),
    concept: toText(raw['concepto']),
  };
}

export function adaptJournalFromBackend(raw: unknown): JournalEntry | null {
  const record = unwrapData(raw);
  if (!isRecord(record)) return null;
  const id = toText(record['id']);
  const concept = toText(record['concepto']);
  if (!id || !concept) return null;
  const lines = Array.isArray(record['detalles'])
    ? record['detalles'].map(adaptJournalLine).filter((line): line is JournalLine => line !== null)
    : [];
  return {
    id,
    date: toText(record['fecha']),
    concept,
    type: toText(record['tipo'], 'MANUAL'),
    currency: toText(record['moneda'], 'NIO'),
    status: toText(record['estado'], 'registrado'),
    createdBy: toText(record['creado_por']),
    createdAt: toText(record['creado_en']),
    debit: fromCents(record['debe_cents']),
    credit: fromCents(record['haber_cents']),
    lines,
  };
}

export function adaptJournalsFromBackend(response: unknown): JournalEntry[] {
  const list = unwrapData(response);
  if (!Array.isArray(list)) return [];
  return list
    .map((raw) => adaptJournalFromBackend(raw))
    .filter((item): item is JournalEntry => item !== null);
}

function adaptMovement(raw: unknown): LedgerMovement | null {
  if (!isRecord(raw)) return null;
  return {
    date: toText(raw['fecha'] ?? raw['date']),
    concept: toText(raw['concepto'] ?? raw['concept']),
    debit: fromCents(raw['debe_cents'] ?? raw['debe']),
    credit: fromCents(raw['haber_cents'] ?? raw['haber']),
  };
}

export function adaptLedgerBookFromBackend(response: unknown): LedgerBook {
  const record = unwrapData(response);
  if (!isRecord(record)) {
    return { account: null, openingBalance: 0, closingBalance: 0, movements: [] };
  }
  const movements = Array.isArray(record['movimientos'])
    ? record['movimientos']
        .map(adaptMovement)
        .filter((item): item is LedgerMovement => item !== null)
    : [];
  return {
    account: adaptAccountFromBackend(record['cuenta']),
    openingBalance: fromCents(record['saldo_inicial_cents']),
    closingBalance: fromCents(record['saldo_final_cents']),
    movements,
  };
}

export function adaptDashboardFromBackend(response: unknown): FinancialDashboard | null {
  const record = unwrapData(response);
  if (!isRecord(record) || !isRecord(record['kpis'])) return null;
  const kpis = record['kpis'];
  const alerts = Array.isArray(record['alertas'])
    ? record['alertas'].filter(isRecord).map((alert) => ({
        layer: toText(alert['capa']),
        frequency: toText(alert['frecuencia']),
        indicator: toText(alert['indicador']),
        status: toText(alert['estado']),
        threshold: toText(alert['umbral']),
        value:
          alert['valor'] === null || alert['valor'] === undefined ? null : toNumber(alert['valor']),
        action: toText(alert['accion']),
      }))
    : [];
  return {
    period: toText(record['periodo']),
    kpis: {
      period: toText(kpis['periodo']),
      gmv: fromCents(kpis['gmv_cents']),
      paidOrders: toNumber(kpis['pedidos_pagados']),
      deliveredOrders: toNumber(kpis['pedidos_entregados']),
      commissionIncome: fromCents(kpis['ingresos_comisiones_cents']),
      returns: toNumber(kpis['devoluciones']),
      activeSellers: toNumber(kpis['vendedores_activos']),
    },
    alerts,
  };
}

export function adaptProjectionsFromBackend(response: unknown): ProjectionSummary[] {
  const list = unwrapData(response);
  if (!Array.isArray(list)) return [];
  return list
    .filter(isRecord)
    .map((raw) => ({
      id: toText(raw['id']),
      name: toText(raw['nombre']),
      horizonMonths: toNumber(raw['horizonte_meses']),
      createdAt: toText(raw['creado_en']),
    }))
    .filter((item) => !!item.id && !!item.name);
}

export function adaptBreakEvenFromBackend(response: unknown): BreakEven {
  const record = unwrapData(response);
  if (!isRecord(record)) return { cashBreakEven: 0, ordersBreakEven: 0, safetyMargin: [] };
  const margin = Array.isArray(record['margen_seguridad_por_mes'])
    ? record['margen_seguridad_por_mes'].map((item) =>
        isRecord(item) ? toNumber(item['margen_seguridad']) : toNumber(item),
      )
    : [];
  return {
    cashBreakEven: fromCents(record['punto_equilibrio_caja_cents']),
    ordersBreakEven: toNumber(record['pedidos_equilibrio_caja']),
    safetyMargin: margin,
  };
}

export function journalToPayload(input: {
  date: string;
  concept: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
}): Record<string, unknown> {
  return {
    concepto: input.concept.trim(),
    fecha: input.date,
    tipo: 'MANUAL',
    detalles: [
      {
        cuenta_codigo: input.debitAccount,
        debe_cents: Math.round(input.amount * 100),
        haber_cents: 0,
      },
      {
        cuenta_codigo: input.creditAccount,
        debe_cents: 0,
        haber_cents: Math.round(input.amount * 100),
      },
    ],
  };
}
