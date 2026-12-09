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
  if (!isRecord(response)) {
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
  const businesses: AnalyticsBusiness[] = Array.isArray(response['negocios'])
    ? response['negocios'].filter(isRecord).map((raw) => ({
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
  const evolution: AnalyticsEvolution[] = Array.isArray(response['evolucion'])
    ? response['evolucion'].filter(isRecord).map((raw) => ({
        period: toText(raw['periodo']),
        orders: toNumber(raw['ordenes']),
        sales: fromCents(raw['ventas_cents']),
      }))
    : [];
  return { totals: adaptTotals(response['totales']), businesses, evolution };
}

export function adaptRetentionFromBackend(response: unknown): CohortRetention {
  if (!isRecord(response)) return { firstMonth: 0, cohorts: 0 };
  return {
    firstMonth: toNumber(response['retencion_mes_1']),
    cohorts: Array.isArray(response['cohortes']) ? response['cohortes'].length : 0,
  };
}

export function adaptSettlementsFromBackend(response: unknown): CompanySettlement[] {
  if (!Array.isArray(response)) return [];
  return response.filter(isRecord).map((raw) => ({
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
  if (!Array.isArray(response)) return [];
  return response.filter(isRecord).map((raw) => ({
    businessId: toText(raw['negocio_id']),
    businessName: toText(raw['negocio_nombre'], 'Negocio'),
    orders: toNumber(raw['ordenes']),
    sales: fromCents(raw['ventas_cents']),
    commissions: fromCents(raw['comisiones_cents']),
    entrepreneur: fromCents(raw['empresario_cents']),
  }));
}
