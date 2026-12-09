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
  if (!isRecord(raw)) return null;
  const code = toText(raw['codigo']);
  const name = toText(raw['nombre']);
  if (!code || !name) return null;
  return {
    code,
    name,
    type: toText(raw['tipo']),
    nature: toText(raw['naturaleza']),
    level: toNumber(raw['nivel']),
    status: toText(raw['estado'], 'activa'),
  };
}

export function adaptAccountsFromBackend(response: unknown): LedgerAccount[] {
  if (!Array.isArray(response)) return [];
  return response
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
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const concept = toText(raw['concepto']);
  if (!id || !concept) return null;
  const lines = Array.isArray(raw['detalles'])
    ? raw['detalles'].map(adaptJournalLine).filter((line): line is JournalLine => line !== null)
    : [];
  return {
    id,
    date: toText(raw['fecha']),
    concept,
    type: toText(raw['tipo'], 'MANUAL'),
    currency: toText(raw['moneda'], 'NIO'),
    status: toText(raw['estado'], 'registrado'),
    createdBy: toText(raw['creado_por']),
    createdAt: toText(raw['creado_en']),
    debit: fromCents(raw['debe_cents']),
    credit: fromCents(raw['haber_cents']),
    lines,
  };
}

export function adaptJournalsFromBackend(response: unknown): JournalEntry[] {
  if (!Array.isArray(response)) return [];
  return response
    .map(adaptJournalFromBackend)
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
  if (!isRecord(response)) {
    return { account: null, openingBalance: 0, closingBalance: 0, movements: [] };
  }
  const movements = Array.isArray(response['movimientos'])
    ? response['movimientos']
        .map(adaptMovement)
        .filter((item): item is LedgerMovement => item !== null)
    : [];
  return {
    account: adaptAccountFromBackend(response['cuenta']),
    openingBalance: fromCents(response['saldo_inicial_cents']),
    closingBalance: fromCents(response['saldo_final_cents']),
    movements,
  };
}

export function adaptDashboardFromBackend(response: unknown): FinancialDashboard | null {
  if (!isRecord(response) || !isRecord(response['kpis'])) return null;
  const kpis = response['kpis'];
  const alerts = Array.isArray(response['alertas'])
    ? response['alertas'].filter(isRecord).map((alert) => ({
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
    period: toText(response['periodo']),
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
  if (!Array.isArray(response)) return [];
  return response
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
  if (!isRecord(response)) return { cashBreakEven: 0, ordersBreakEven: 0, safetyMargin: [] };
  const margin = Array.isArray(response['margen_seguridad_por_mes'])
    ? response['margen_seguridad_por_mes'].map(toNumber)
    : [];
  return {
    cashBreakEven: fromCents(response['punto_equilibrio_caja_cents']),
    ordersBreakEven: toNumber(response['pedidos_equilibrio_caja']),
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
