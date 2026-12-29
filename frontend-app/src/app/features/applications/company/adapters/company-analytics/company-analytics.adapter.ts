import type {
  AnalyticsBusiness,
  AnalyticsEvolution,
  AnalyticsTotals,
  BusinessAnalytics,
  BusinessReport,
  CohortRetention,
  CompanySettlement,
} from '../../models/company-analytics.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function unwrapEnvelope(value: unknown): unknown {
  return isRecord(value) && 'data' in value ? value['data'] : value;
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

function adaptTotals(raw: unknown): AnalyticsTotals {
  const value = isRecord(raw) ? raw : {};
  return {
    orders: toNumber(value['ordenes']),
    uniqueClients: toNumber(value['clientes_unicos']),
    sales: fromCents(value['ventas_cents']),
    commissions: fromCents(value['comisiones_cents']),
    margin: fromCents(value['margen_estimado_cents']),
    averageTicket: fromCents(value['ticket_promedio_cents']),
  };
}

export function adaptBusinessAnalyticsFromBackend(response: unknown): BusinessAnalytics {
  const value = unwrapEnvelope(response);
  if (!isRecord(value)) {
    return {
      totals: {
        orders: 0,
        uniqueClients: 0,
        sales: 0,
        commissions: 0,
        margin: 0,
        averageTicket: 0,
      },
      businesses: [],
      evolution: [],
    };
  }
  const businesses: AnalyticsBusiness[] = Array.isArray(value['negocios'])
    ? value['negocios'].filter(isRecord).map((raw) => ({
        id: toText(raw['negocio_id']),
        name: toText(raw['negocio_nombre'], 'Negocio'),
        orders: toNumber(raw['ordenes']),
        uniqueClients: toNumber(raw['clientes_unicos']),
        sales: fromCents(raw['ventas_cents']),
        commissions: fromCents(raw['comisiones_cents']),
        margin: fromCents(raw['margen_estimado_cents']),
        averageTicket: fromCents(raw['ticket_promedio_cents']),
      }))
    : [];
  const evolutionSource = Array.isArray(value['evolucion_total'])
    ? value['evolucion_total']
    : value['evolucion'];
  const grouped = new Map<string, AnalyticsEvolution>();
  if (Array.isArray(evolutionSource)) {
    for (const item of evolutionSource.filter(isRecord)) {
      const period = toText(item['periodo']);
      if (!period) continue;
      const current = grouped.get(period) ?? { period, orders: 0, sales: 0 };
      current.orders += toNumber(item['ordenes']);
      current.sales += fromCents(item['ventas_cents']);
      grouped.set(period, current);
    }
  }
  const evolution = [...grouped.values()].sort((a, b) => a.period.localeCompare(b.period));
  return { totals: adaptTotals(value['totales']), businesses, evolution };
}

export function adaptRetentionFromBackend(response: unknown): CohortRetention {
  const value = unwrapEnvelope(response);
  if (!isRecord(value)) return { firstMonth: 0, cohorts: 0 };
  const totales = isRecord(value['totales']) ? value['totales'] : value;
  return {
    firstMonth: toNumber(totales['retencion_mes_1_pct'] ?? totales['retencion_mes_1']),
    cohorts: Array.isArray(value['cohortes'])
      ? value['cohortes'].length
      : toNumber(totales['cohortes']),
  };
}

export function adaptSettlementsFromBackend(response: unknown): CompanySettlement[] {
  const value = unwrapEnvelope(response);
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((raw) => ({
    id: toText(raw['id']),
    businessId: toText(raw['negocio_id']),
    periodStart: toText(raw['periodo_inicio']),
    periodEnd: toText(raw['periodo_fin']),
    amount: fromCents(raw['monto_cents']),
    status: toText(raw['estado']),
    createdAt: toText(raw['creado_en']),
  }));
}

export function adaptBusinessReportsFromBackend(response: unknown): BusinessReport[] {
  const value = unwrapEnvelope(response);
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((raw) => ({
    businessId: toText(raw['negocio_id']),
    businessName: toText(raw['negocio_nombre'], 'Negocio'),
    orders: toNumber(raw['ordenes']),
    sales: fromCents(raw['ventas_cents']),
    commissions: fromCents(raw['comisiones_cents']),
    entrepreneur: fromCents(raw['empresario_cents']),
  }));
}
