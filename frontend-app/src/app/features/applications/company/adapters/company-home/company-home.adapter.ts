import { unwrapApiListResponse } from '@core/models/api-response.dto';
import { computeCashKpis } from '@domains/finance/public-api';
import { computeExpensesSummary } from '@domains/expenses/public-api';
import type {
  HomeAlert,
  HomeChartPoint,
  HomeCommercialBusiness,
  HomeCommercialData,
  HomeCommercialTotals,
  HomeCohort,
  HomeEvolutionPoint,
  HomeFinanceCategory,
  HomeFinanceData,
  HomeFinanceSources,
  HomeInventoryData,
  HomeInventoryItem,
  HomeKpi,
  HomeLogisticsData,
  HomeOrdersData,
  HomeOrdersDay,
  HomeOrdersStatus,
  HomeOrdersTotals,
  HomePeriod,
  HomeRetention,
  HomeTeamData,
} from '../../models/company-home.model';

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

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayKey(now: Date = new Date()): string {
  return dateKey(now);
}

/** Rango local `YYYY-MM-DD` (inclusive) para los presets del Inicio. */
export function homePeriodRange(
  period: HomePeriod,
  now: Date = new Date(),
): { desde: string; hasta: string } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = (days: number): Date =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  if (period === 'today') return { desde: dateKey(today), hasta: dateKey(today) };
  if (period === '7d') return { desde: dateKey(daysAgo(6)), hasta: dateKey(today) };
  if (period === '30d') return { desde: dateKey(daysAgo(29)), hasta: dateKey(today) };
  return {
    desde: dateKey(new Date(today.getFullYear(), today.getMonth(), 1)),
    hasta: dateKey(today),
  };
}

function adaptCommercialTotals(raw: unknown): HomeCommercialTotals {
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

export function adaptHomeCommercialFromBackend(response: unknown): HomeCommercialData {
  const value = unwrapEnvelope(response);
  const root = isRecord(value) ? value : {};
  const comercial = isRecord(root['comercial']) ? root['comercial'] : {};
  const clientes = isRecord(root['clientes']) ? root['clientes'] : {};
  const retencionRaw = isRecord(clientes['retencion']) ? clientes['retencion'] : {};
  const retention: HomeRetention = {
    cohorts: toNumber(retencionRaw['cohortes']),
    clients: toNumber(retencionRaw['clientes']),
    firstMonthPct: toNumber(retencionRaw['retencion_mes_1_pct']),
  };
  const businesses: HomeCommercialBusiness[] = Array.isArray(comercial['negocios'])
    ? comercial['negocios'].filter(isRecord).map((raw) => ({
        id: toText(raw['negocio_id']),
        name: toText(raw['negocio_nombre'], 'Negocio'),
        orders: toNumber(raw['ordenes']),
        uniqueClients: toNumber(raw['clientes_unicos']),
        sales: fromCents(raw['ventas_cents']),
        margin: fromCents(raw['margen_estimado_cents']),
      }))
    : [];
  const evolution: HomeEvolutionPoint[] = Array.isArray(comercial['evolucion'])
    ? comercial['evolucion'].filter(isRecord).map((raw) => ({
        period: toText(raw['periodo']),
        orders: toNumber(raw['ordenes']),
        sales: fromCents(raw['ventas_cents']),
      }))
    : [];
  const cohortesRaw = Array.isArray(clientes['cohortes']) ? clientes['cohortes'] : [];
  const cohorts: HomeCohort[] = cohortesRaw.filter(isRecord).map((raw) => ({
    period: toText(raw['periodo']),
    clients: toNumber(raw['clientes']),
    months: Array.isArray(raw['meses'])
      ? raw['meses'].filter(isRecord).map((mes) => ({
          index: toNumber(mes['indice']),
          retentionPct: toNumber(mes['retencion_pct']),
        }))
      : [],
  }));
  return {
    totals: adaptCommercialTotals(comercial['totales']),
    evolution,
    businesses,
    retention: { ...retention, cohorts: retention.cohorts || cohorts.length },
    cohorts,
    updatedAt: toText(root['actualizado_en']),
  };
}

export function adaptHomeOrdersFromBackend(response: unknown): HomeOrdersData {
  const value = unwrapEnvelope(response);
  const root = isRecord(value) ? value : {};
  const totalsRaw = isRecord(root['totales']) ? root['totales'] : {};
  const totals: HomeOrdersTotals = {
    orders: toNumber(totalsRaw['pedidos']),
    paidOrders: toNumber(totalsRaw['pedidos_cobrados']),
    pendingOrders: toNumber(totalsRaw['pedidos_por_confirmar']),
    cancelledOrders: toNumber(totalsRaw['pedidos_cancelados']),
    returnedOrders: toNumber(totalsRaw['pedidos_devueltos']),
    collectedSales: fromCents(totalsRaw['ventas_cobradas_cents']),
    createdSales: fromCents(totalsRaw['ventas_creadas_cents']),
    averageTicket: fromCents(totalsRaw['ticket_promedio_cents']),
    uniqueClients: toNumber(totalsRaw['clientes_unicos']),
  };
  const byStatus: HomeOrdersStatus[] = Array.isArray(root['por_estado'])
    ? root['por_estado'].filter(isRecord).map((raw) => ({
        status: toText(raw['estado'], 'sin_estado'),
        orders: toNumber(raw['ordenes']),
        total: fromCents(raw['total_cents']),
      }))
    : [];
  const daily: HomeOrdersDay[] = Array.isArray(root['serie_diaria'])
    ? root['serie_diaria'].filter(isRecord).map((raw) => ({
        date: toText(raw['fecha']),
        orders: toNumber(raw['ordenes']),
        sales: fromCents(raw['ventas_cents']),
        pending: toNumber(raw['por_confirmar']),
      }))
    : [];
  return { totals, byStatus, daily, updatedAt: toText(root['actualizado_en']) };
}

export function buildHomeFinanceData(
  sources: HomeFinanceSources,
  now: Date = new Date(),
): HomeFinanceData {
  const cash = computeCashKpis(sources.movements, now);
  const expenses = computeExpensesSummary(sources.expenses, now);
  const today = todayKey(now);
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const banksTotal = roundMoney(
    sources.accounts.reduce((sum, account) => sum + account.balance, 0),
  );

  let purchasesMonth = 0;
  let purchasesPending = 0;
  for (const purchase of sources.purchases) {
    if (purchase.status === 'anulada') continue;
    if (purchase.date.startsWith(monthPrefix)) purchasesMonth += purchase.total;
    if (purchase.status === 'pendiente') purchasesPending += purchase.total;
  }

  let payablesPending = 0;
  let payablesOverdue = 0;
  let payablesOverdueCount = 0;
  for (const payable of sources.payables) {
    if (payable.status === 'pagada') continue;
    payablesPending += payable.amount;
    if (payable.dueDate && payable.dueDate < today) {
      payablesOverdue += payable.amount;
      payablesOverdueCount += 1;
    }
  }

  const categories = new Map<string, number>();
  for (const expense of sources.expenses) {
    if (expense.status === 'cancelado') continue;
    if (!expense.date.startsWith(monthPrefix)) continue;
    categories.set(expense.category, (categories.get(expense.category) ?? 0) + expense.amount);
  }
  const expensesByCategory: HomeFinanceCategory[] = [...categories.entries()]
    .map(([category, amount]) => ({ category, amount: roundMoney(amount) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return {
    cashAvailable: roundMoney(cash.available + banksTotal),
    cashBalance: cash.available,
    banksTotal,
    banksCount: sources.accounts.length,
    monthIncome: cash.monthIncome,
    monthExpense: cash.monthExpense,
    expensesMonth: expenses.month,
    expensesPending: expenses.pending,
    purchasesMonth: roundMoney(purchasesMonth),
    purchasesPending: roundMoney(purchasesPending),
    payablesPending: roundMoney(payablesPending),
    payablesOverdue: roundMoney(payablesOverdue),
    payablesOverdueCount,
    expensesByCategory,
  };
}

export function adaptHomeInventoryFromBackend(response: unknown): HomeInventoryData {
  const rows = unwrapApiListResponse<unknown>(response).filter(isRecord);
  let outOfStock = 0;
  let stockUnits = 0;
  const outOfStockItems: HomeInventoryItem[] = [];
  for (const raw of rows) {
    const available = toNumber(raw['disponible'] ?? raw['stock']);
    const estado = toText(raw['estado']).toLowerCase();
    stockUnits += Math.max(0, available);
    if (estado === 'agotado' || available <= 0) {
      outOfStock += 1;
      if (outOfStockItems.length < 5) {
        outOfStockItems.push({
          name: toText(raw['nombre'] ?? raw['name'], 'Producto'),
          sku: toText(raw['sku'] ?? raw['codigo']),
          available,
        });
      }
    }
  }
  return { totalSkus: rows.length, outOfStock, stockUnits, outOfStockItems };
}

export function adaptHomeLogisticsFromBackend(response: unknown): HomeLogisticsData {
  const rows = unwrapApiListResponse<unknown>(response).filter(isRecord);
  const data: HomeLogisticsData = {
    total: rows.length,
    inPreparation: 0,
    inTransit: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };
  for (const raw of rows) {
    const estado = toText(raw['estado'] ?? raw['status']).toLowerCase();
    if (estado === 'en_preparacion') data.inPreparation += 1;
    else if (estado === 'enviada' || estado === 'en_transito') data.inTransit += 1;
    else if (estado === 'entregada' || estado === 'entregado') data.delivered += 1;
    else if (estado === 'cancelada' || estado === 'cancelado') data.cancelled += 1;
    else if (estado === 'devuelta' || estado === 'devuelto') data.returned += 1;
  }
  return data;
}

export function adaptHomeTeamFromBackend(
  storesResponse: unknown,
  settlementsResponse: unknown,
): HomeTeamData {
  const stores = unwrapApiListResponse<unknown>(storesResponse).filter(isRecord);
  const settlements = unwrapApiListResponse<unknown>(settlementsResponse).filter(isRecord);
  let pendingSettlements = 0;
  let settlementsAmount = 0;
  for (const raw of settlements) {
    const estado = toText(raw['estado']).toLowerCase();
    if (estado === 'pagada' || estado === 'pagado') continue;
    pendingSettlements += 1;
    const cents = raw['monto_cents'];
    if (cents !== undefined && cents !== null) {
      settlementsAmount += fromCents(cents);
    } else {
      const monto = raw['monto'];
      settlementsAmount +=
        typeof monto === 'number' ? monto : toNumber(String(monto ?? '').replace(',', '.'));
    }
  }
  return {
    stores: stores.length,
    pendingSettlements,
    settlementsAmount: roundMoney(settlementsAmount),
    latestSettlementCount: settlements.length,
  };
}

export function buildHomeAlerts(input: {
  orders: HomeOrdersData | null;
  finance: HomeFinanceData | null;
  inventory: HomeInventoryData | null;
  logistics: HomeLogisticsData | null;
  team: HomeTeamData | null;
}): HomeAlert[] {
  const alerts: HomeAlert[] = [];
  if (input.orders && input.orders.totals.pendingOrders > 0) {
    alerts.push({
      id: 'orders-pending',
      severity: 'medium',
      title: 'Ventas por confirmar',
      detail: `${input.orders.totals.pendingOrders} pedidos esperan confirmación de cobro.`,
      link: '/app/empresa/ventas',
    });
  }
  if (input.finance) {
    if (input.finance.cashAvailable < 0) {
      alerts.push({
        id: 'cash-negative',
        severity: 'high',
        title: 'Caja en negativo',
        detail: 'El saldo disponible de caja y bancos es menor que cero.',
        link: '/app/empresa/caja',
      });
    }
    if (input.finance.payablesOverdueCount > 0) {
      alerts.push({
        id: 'payables-overdue',
        severity: 'high',
        title: 'Cuentas por pagar vencidas',
        detail: `${input.finance.payablesOverdueCount} cuentas vencidas por ${input.finance.payablesOverdue.toFixed(2)}.`,
        link: '/app/empresa/cuentas-por-pagar',
      });
    }
  }
  if (input.inventory && input.inventory.outOfStock > 0) {
    alerts.push({
      id: 'inventory-out',
      severity: 'medium',
      title: 'Productos agotados',
      detail: `${input.inventory.outOfStock} productos no tienen stock disponible.`,
      link: '/app/empresa/productos',
    });
  }
  if (input.logistics && input.logistics.cancelled + input.logistics.returned > 0) {
    alerts.push({
      id: 'logistics-issues',
      severity: 'low',
      title: 'Envíos con incidencias',
      detail: `${input.logistics.cancelled} cancelados y ${input.logistics.returned} devueltos.`,
      link: '/app/empresa/logistica',
    });
  }
  if (input.team && input.team.pendingSettlements > 0) {
    alerts.push({
      id: 'settlements-pending',
      severity: 'low',
      title: 'Liquidaciones pendientes',
      detail: `${input.team.pendingSettlements} liquidaciones por pagar.`,
      link: '/app/empresa/estadisticas',
    });
  }
  return alerts;
}

export function buildHomeKpis(input: {
  commercial: HomeCommercialData | null;
  orders: HomeOrdersData | null;
  finance: HomeFinanceData | null;
}): HomeKpi[] {
  const orders = input.orders?.totals;
  const commercial = input.commercial?.totals;
  const finance = input.finance;
  return [
    {
      testId: 'home-kpi-sales',
      label: 'Ventas cobradas',
      value: orders?.collectedSales ?? 0,
      money: true,
      hint: `${orders?.paidOrders ?? 0} pedidos cobrados`,
      icon: 'fa-solid fa-sack-dollar',
      tone: 'emerald',
    },
    {
      testId: 'home-kpi-orders',
      label: 'Pedidos del periodo',
      value: orders?.orders ?? 0,
      money: false,
      hint: `${orders?.pendingOrders ?? 0} por confirmar`,
      icon: 'fa-solid fa-receipt',
      tone: 'accent',
    },
    {
      testId: 'home-kpi-ticket',
      label: 'Ticket promedio',
      value: orders?.averageTicket ?? commercial?.averageTicket ?? 0,
      money: true,
      hint: 'por pedido cobrado',
      icon: 'fa-solid fa-chart-line',
      tone: 'blue',
    },
    {
      testId: 'home-kpi-clients',
      label: 'Clientes únicos',
      value: commercial?.uniqueClients ?? orders?.uniqueClients ?? 0,
      money: false,
      hint: `${input.commercial?.retention.firstMonthPct ?? 0}% retención mes 1`,
      icon: 'fa-solid fa-user-group',
      tone: 'accent',
    },
    {
      testId: 'home-kpi-cash',
      label: 'Caja y bancos',
      value: finance?.cashAvailable ?? 0,
      money: true,
      hint: `${finance?.banksCount ?? 0} cuentas bancarias`,
      icon: 'fa-solid fa-wallet',
      tone: finance && finance.cashAvailable < 0 ? 'red' : 'emerald',
    },
    {
      testId: 'home-kpi-expenses',
      label: 'Gastos del mes',
      value: finance?.expensesMonth ?? 0,
      money: true,
      hint: `${finance?.payablesOverdueCount ?? 0} cuentas vencidas`,
      icon: 'fa-solid fa-arrow-trend-down',
      tone: 'amber',
    },
    {
      testId: 'home-kpi-commissions',
      label: 'Comisiones estimadas',
      value: commercial?.commissions ?? 0,
      money: true,
      hint: 'ventas entregadas',
      icon: 'fa-solid fa-hand-holding-dollar',
      tone: 'blue',
    },
    {
      testId: 'home-kpi-margin',
      label: 'Margen estimado',
      value: commercial?.margin ?? 0,
      money: true,
      hint: 'ventas entregadas − comisiones',
      icon: 'fa-solid fa-scale-balanced',
      tone: 'accent',
    },
  ];
}

export function buildSalesChart(daily: readonly HomeOrdersDay[]): readonly HomeChartPoint[] {
  return [...daily]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      label: day.date.slice(5),
      value: day.sales,
      hint: `${day.orders} pedidos`,
    }));
}

export function buildBusinessBars(
  businesses: readonly HomeCommercialBusiness[],
): readonly HomeChartPoint[] {
  return businesses.slice(0, 6).map((business) => ({
    label: business.name,
    value: business.sales,
    hint: `${business.orders} pedidos`,
  }));
}

export function buildRetentionBars(cohorts: readonly HomeCohort[]): readonly HomeChartPoint[] {
  return [...cohorts]
    .reverse()
    .slice(0, 6)
    .map((cohort) => {
      const monthOne = cohort.months.find((month) => month.index === 1);
      return {
        label: cohort.period,
        value: monthOne?.retentionPct ?? 0,
        hint: `${cohort.clients} clientes`,
      };
    });
}

export function buildExpenseBars(
  categories: readonly HomeFinanceCategory[],
): readonly HomeChartPoint[] {
  return categories.map((item) => ({ label: item.category, value: item.amount }));
}

export function buildStatusBars(byStatus: readonly HomeOrdersStatus[]): readonly HomeChartPoint[] {
  return byStatus.map((item) => ({
    label: item.status,
    value: item.orders,
    hint: `${item.total.toFixed(2)}`,
  }));
}
