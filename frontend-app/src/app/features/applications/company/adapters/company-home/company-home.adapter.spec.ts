import {
  adaptHomeCommercialFromBackend,
  adaptHomeInventoryFromBackend,
  adaptHomeLogisticsFromBackend,
  adaptHomeOrdersFromBackend,
  adaptHomeTeamFromBackend,
  buildBusinessBars,
  buildBusinessDonut,
  buildCollectionGauge,
  buildEvolutionChart,
  buildExpenseBars,
  buildHomeAlerts,
  buildHomeFinanceData,
  buildHomeKpis,
  buildRetentionBars,
  buildSalesChart,
  buildSalesForecast,
  buildStatusBars,
  homePeriodRange,
} from './company-home.adapter';
import type { CashMovement } from '@domains/finance/public-api';
import type { BankAccount } from '@domains/banks/public-api';
import type { ExpenseRecord } from '@domains/expenses/public-api';
import type { PurchaseRecord } from '@domains/purchases/public-api';
import type { PayableRecord } from '@domains/payables/public-api';

const NOW = new Date(2026, 11, 29, 15, 30);

const movement = (overrides: Partial<CashMovement> = {}): CashMovement => ({
  id: 'mov-1',
  date: '2026-12-10',
  createdAt: '2026-12-10T12:00:00.000Z',
  type: 'ingreso',
  concept: 'Venta',
  amount: 500,
  currency: 'NIO',
  originalAmount: 500,
  exchangeRate: 1,
  paymentMethod: 'efectivo',
  category: 'venta',
  source: 'manual',
  status: 'completado',
  reference: '',
  observations: '',
  ...overrides,
});

const account: BankAccount = {
  id: 'acc-1',
  bank: 'Banco',
  alias: 'Principal',
  accountNumber: '123',
  type: 'corriente',
  balance: 300,
};

const expense = (overrides: Partial<ExpenseRecord> = {}): ExpenseRecord => ({
  id: 'exp-1',
  date: '2026-12-05',
  concept: 'Luz',
  category: 'servicios',
  type: 'inmediato',
  amount: 100,
  paymentMethod: 'efectivo',
  status: 'pagado',
  includesVat: false,
  irRetention: 0,
  beneficiary: '',
  notes: '',
  scheduledFor: '',
  recurrence: '',
  createdAt: '2026-12-05T12:00:00.000Z',
  ...overrides,
});

const purchase: PurchaseRecord = {
  id: 'pur-1',
  number: 'C-1',
  date: '2026-12-03',
  supplierId: null,
  supplierName: 'Proveedor',
  paymentMethod: 'efectivo',
  status: 'pendiente',
  origin: 'productos',
  costType: 'inventario',
  lines: [],
  subtotal: 200,
  retention: 0,
  total: 200,
  notes: '',
  userName: '',
  createdAt: '2026-12-03T12:00:00.000Z',
};

const payable = (overrides: Partial<PayableRecord> = {}): PayableRecord => ({
  id: 'pay-1',
  supplier: 'Proveedor',
  concept: 'Compra',
  dueDate: '2026-12-01',
  amount: 150,
  status: 'pendiente',
  paidAt: '',
  ...overrides,
});

describe('company-home.adapter', () => {
  it('debe calcular rangos locales por periodo', () => {
    expect(homePeriodRange('today', NOW)).toEqual({ desde: '2026-12-29', hasta: '2026-12-29' });
    expect(homePeriodRange('7d', NOW)).toEqual({ desde: '2026-12-23', hasta: '2026-12-29' });
    expect(homePeriodRange('30d', NOW)).toEqual({ desde: '2026-11-30', hasta: '2026-12-29' });
    expect(homePeriodRange('month', NOW)).toEqual({ desde: '2026-12-01', hasta: '2026-12-29' });
  });

  it('debe normalizar el resumen comercial envuelto en data', () => {
    const data = adaptHomeCommercialFromBackend({
      data: {
        actualizado_en: '2026-12-29T10:00:00Z',
        comercial: {
          totales: {
            ordenes: 2,
            clientes_unicos: 3,
            ventas_cents: 230000,
            comisiones_cents: 27600,
            margen_estimado_cents: 202400,
            ticket_promedio_cents: 115000,
          },
          evolucion: [{ periodo: '2026-12', ordenes: 2, ventas_cents: 230000 }],
          negocios: [
            {
              negocio_id: 'n-1',
              negocio_nombre: 'Centro',
              ordenes: 2,
              clientes_unicos: 2,
              ventas_cents: 230000,
              margen_estimado_cents: 202400,
            },
          ],
        },
        clientes: {
          retencion: { cohortes: 1, clientes: 5, retencion_mes_1_pct: 40 },
          cohortes: [
            {
              periodo: '2026-11',
              clientes: 5,
              meses: [
                { indice: 0, retencion_pct: 100 },
                { indice: 1, retencion_pct: 40 },
              ],
            },
          ],
        },
      },
    });
    expect(data.totals.sales).toBe(2300);
    expect(data.totals.uniqueClients).toBe(3);
    expect(data.businesses[0]).toMatchObject({ id: 'n-1', name: 'Centro', sales: 2300 });
    expect(data.evolution[0]).toEqual({ period: '2026-12', orders: 2, sales: 2300 });
    expect(data.retention).toEqual({ cohorts: 1, clients: 5, firstMonthPct: 40 });
    expect(data.cohorts[0].months[1].retentionPct).toBe(40);
  });

  it('debe normalizar el resumen operativo de pedidos', () => {
    const data = adaptHomeOrdersFromBackend({
      data: {
        actualizado_en: '2026-12-29T10:00:00Z',
        totales: {
          pedidos: 4,
          pedidos_cobrados: 3,
          pedidos_por_confirmar: 1,
          pedidos_cancelados: 0,
          pedidos_devueltos: 0,
          ventas_cobradas_cents: 90000,
          ventas_creadas_cents: 100000,
          ticket_promedio_cents: 30000,
          clientes_unicos: 2,
        },
        por_estado: [{ estado: 'pagada', ordenes: 3, total_cents: 90000 }],
        serie_diaria: [{ fecha: '2026-12-28', ordenes: 2, ventas_cents: 60000, por_confirmar: 0 }],
      },
    });
    expect(data.totals).toMatchObject({
      orders: 4,
      paidOrders: 3,
      pendingOrders: 1,
      collectedSales: 900,
      averageTicket: 300,
      uniqueClients: 2,
    });
    expect(data.byStatus[0]).toEqual({ status: 'pagada', orders: 3, total: 900 });
    expect(data.daily[0]).toEqual({ date: '2026-12-28', orders: 2, sales: 600, pending: 0 });
  });

  it('debe construir el resumen financiero desde los repositorios', () => {
    const data = buildHomeFinanceData(
      {
        movements: [
          movement(),
          movement({ id: 'mov-2', type: 'egreso', amount: 200, date: '2026-12-11' }),
          movement({ id: 'mov-3', amount: 80, date: '2026-11-01' }),
        ],
        accounts: [account],
        expenses: [
          expense(),
          expense({ id: 'exp-2', category: 'personal', amount: 50, status: 'pendiente' }),
          expense({ id: 'exp-3', category: 'otros', amount: 999, status: 'cancelado' }),
        ],
        purchases: [purchase],
        payables: [payable(), payable({ id: 'pay-2', status: 'pagada', amount: 500 })],
      },
      NOW,
    );
    expect(data.cashBalance).toBe(380);
    expect(data.banksTotal).toBe(300);
    expect(data.cashAvailable).toBe(680);
    expect(data.monthIncome).toBe(500);
    expect(data.monthExpense).toBe(200);
    expect(data.expensesMonth).toBe(150);
    expect(data.expensesPending).toBe(50);
    expect(data.purchasesMonth).toBe(200);
    expect(data.purchasesPending).toBe(200);
    expect(data.payablesPending).toBe(150);
    expect(data.payablesOverdue).toBe(150);
    expect(data.payablesOverdueCount).toBe(1);
    expect(data.expensesByCategory[0]).toEqual({ category: 'servicios', amount: 100 });
  });

  it('debe resumir inventario, logística y equipo tolerando el envelope', () => {
    const inventory = adaptHomeInventoryFromBackend({
      data: [
        { sku: 'A', nombre: 'Producto A', disponible: 3, estado: 'disponible' },
        { sku: 'B', nombre: 'Producto B', disponible: 0, estado: 'agotado' },
      ],
    });
    expect(inventory).toMatchObject({ totalSkus: 2, outOfStock: 1, stockUnits: 3 });
    expect(inventory.outOfStockItems[0]).toMatchObject({ sku: 'B', name: 'Producto B' });

    const logistics = adaptHomeLogisticsFromBackend({
      data: [
        { estado: 'en_preparacion' },
        { estado: 'enviada' },
        { estado: 'entregada' },
        { estado: 'cancelada' },
      ],
    });
    expect(logistics).toEqual({
      total: 4,
      inPreparation: 1,
      inTransit: 1,
      delivered: 1,
      cancelled: 1,
      returned: 0,
    });

    const team = adaptHomeTeamFromBackend(
      { data: [{ id: 't-1' }, { id: 't-2' }] },
      {
        data: [
          { id: 'l-1', estado: 'pendiente', monto_cents: 12000 },
          { id: 'l-2', estado: 'pagada', monto_cents: 5000 },
        ],
      },
    );
    expect(team).toEqual({
      stores: 2,
      pendingSettlements: 1,
      settlementsAmount: 120,
      latestSettlementCount: 2,
    });
  });

  it('debe construir alertas y KPIs a partir de los datos', () => {
    const orders = adaptHomeOrdersFromBackend({
      data: {
        totales: {
          pedidos: 2,
          pedidos_cobrados: 1,
          pedidos_por_confirmar: 1,
          ventas_cobradas_cents: 1000,
          ticket_promedio_cents: 1000,
        },
      },
    });
    const finance = buildHomeFinanceData(
      {
        movements: [],
        accounts: [],
        expenses: [expense()],
        purchases: [],
        payables: [payable()],
      },
      NOW,
    );
    const inventory = adaptHomeInventoryFromBackend([{ sku: 'B', nombre: 'B', disponible: 0 }]);
    const alerts = buildHomeAlerts({ orders, finance, inventory, logistics: null, team: null });
    expect(alerts.map((alert) => alert.id)).toEqual([
      'orders-pending',
      'payables-overdue',
      'inventory-out',
    ]);
    const kpis = buildHomeKpis({ commercial: null, orders, finance });
    expect(kpis.find((kpi) => kpi.testId === 'home-kpi-sales')?.value).toBe(10);
    expect(kpis.find((kpi) => kpi.testId === 'home-kpi-cash')?.value).toBe(0);
  });

  it('debe construir series para los gráficos', () => {
    expect(
      buildSalesChart([
        { date: '2026-12-02', orders: 1, sales: 20, pending: 0 },
        { date: '2026-12-01', orders: 1, sales: 10, pending: 0 },
      ]),
    ).toEqual([
      { label: '12-01', value: 10, hint: '1 pedidos' },
      { label: '12-02', value: 20, hint: '1 pedidos' },
    ]);
    expect(
      buildBusinessBars([
        { id: '1', name: 'A', orders: 1, uniqueClients: 1, sales: 10, margin: 5 },
      ]),
    ).toHaveLength(1);
    expect(buildExpenseBars([{ category: 'x', amount: 2 }])[0].label).toBe('x');
    expect(buildStatusBars([{ status: 'pagada', orders: 2, total: 3 }])[0].value).toBe(2);
    expect(
      buildRetentionBars([
        { period: '2026-11', clients: 2, months: [{ index: 1, retentionPct: 50 }] },
      ])[0],
    ).toEqual({ label: '2026-11', value: 50, hint: '2 clientes' });
  });

  it('debe rellenar días sin ventas y proyectar los próximos siete días', () => {
    const daily = [
      { date: '2026-12-28', orders: 1, sales: 100, pending: 0 },
      { date: '2026-12-29', orders: 2, sales: 200, pending: 0 },
    ];
    const chart = buildSalesChart(daily, '7d', NOW);
    expect(chart).toHaveLength(7);
    expect(chart[0]).toEqual({ label: '12-23', value: 0, hint: '0 pedidos' });
    expect(chart[5]).toEqual({ label: '12-28', value: 100, hint: '1 pedidos' });
    expect(chart[6]).toEqual({ label: '12-29', value: 200, hint: '2 pedidos' });

    const forecast = buildSalesForecast(daily, '7d', NOW);
    expect(forecast).toHaveLength(7);
    expect(forecast[0].label).toBe('12-30');
    expect(forecast[0].hint).toBe('Proyección');
    expect(forecast.every((point) => point.value >= 0)).toBe(true);
    expect(buildSalesForecast([], '7d', NOW)).toEqual([]);
    expect(
      buildSalesForecast([{ date: '2026-12-29', orders: 0, sales: 0, pending: 0 }], 'today', NOW),
    ).toEqual([]);
    const flatForecast = buildSalesForecast(
      [{ date: '2026-12-29', orders: 1, sales: 100, pending: 0 }],
      'today',
      NOW,
    );
    expect(flatForecast).toHaveLength(7);
    expect(flatForecast.every((point) => point.value === 100)).toBe(true);
  });

  it('debe construir evolución histórica, dona de negocios y medidor de cobro', () => {
    expect(
      buildEvolutionChart([
        { period: '2026-11', orders: 1, sales: 50 },
        { period: '2026-12', orders: 2, sales: 100 },
      ]),
    ).toEqual([
      { label: '2026-11', value: 50, hint: '1 pedidos' },
      { label: '2026-12', value: 100, hint: '2 pedidos' },
    ]);

    const businesses = Array.from({ length: 7 }, (_, index) => ({
      id: `n-${index}`,
      name: `Negocio ${index + 1}`,
      orders: 1,
      uniqueClients: 1,
      sales: (7 - index) * 100,
      margin: 10,
    }));
    const donut = buildBusinessDonut([
      ...businesses,
      { ...businesses[0], id: 'zero', name: 'Sin ventas', sales: 0 },
    ]);
    expect(donut.total).toBe(2800);
    expect(donut.segments).toHaveLength(6);
    expect(donut.segments[5]).toMatchObject({ label: 'Otros', value: 300 });
    expect(buildBusinessDonut([])).toEqual({ segments: [], total: 0 });
    const smallDonut = buildBusinessDonut(businesses.slice(0, 2));
    expect(smallDonut.segments).toHaveLength(2);
    expect(smallDonut.segments.some((segment) => segment.label === 'Otros')).toBe(false);

    const orders = adaptHomeOrdersFromBackend({
      data: {
        totales: {
          pedidos: 4,
          pedidos_cobrados: 2,
          ventas_creadas_cents: 100000,
          ventas_cobradas_cents: 50000,
        },
      },
    });
    expect(buildCollectionGauge(orders)).toEqual({
      percent: 50,
      detail: '2 de 4 pedidos cobrados',
    });
    expect(buildCollectionGauge(null)).toEqual({
      percent: 0,
      detail: 'Sin pedidos en el periodo',
    });
    const noCreated = adaptHomeOrdersFromBackend({
      data: { totales: { pedidos: 2, pedidos_cobrados: 1 } },
    });
    expect(buildCollectionGauge(noCreated).percent).toBe(50);
    const noOrders = adaptHomeOrdersFromBackend({ data: { totales: {} } });
    expect(buildCollectionGauge(noOrders)).toEqual({
      percent: 0,
      detail: '0 de 0 pedidos cobrados',
    });
  });

  it('debe tolerar respuestas nulas o con campos faltantes', () => {
    const commercial = adaptHomeCommercialFromBackend({
      comercial: {
        totales: null,
        negocios: [null, { negocio_id: 'n-1' }],
        evolucion: [null, { periodo: '2026-12', ventas_cents: '100' }],
      },
      clientes: {
        retencion: 'x',
        cohortes: [{ periodo: '2026-12', meses: [null, { indice: 1 }] }, { periodo: '2026-11' }],
      },
    });
    expect(commercial.totals.orders).toBe(0);
    expect(commercial.businesses[0].name).toBe('Negocio');
    expect(commercial.evolution[0].sales).toBe(1);
    expect(commercial.retention.cohorts).toBe(2);
    expect(commercial.cohorts[0].months[0]).toEqual({ index: 1, retentionPct: 0 });
    expect(commercial.cohorts[1].months).toEqual([]);

    const emptyCommercial = adaptHomeCommercialFromBackend(null);
    expect(emptyCommercial.businesses).toEqual([]);
    expect(emptyCommercial.evolution).toEqual([]);
    expect(emptyCommercial.cohorts).toEqual([]);

    const orders = adaptHomeOrdersFromBackend({
      totales: { pedidos: '2', ventas_cobradas_cents: '1500' },
      por_estado: [null, { estado: 'creada' }],
      serie_diaria: [null, { fecha: '2026-12-01', ventas_cents: '1500' }],
    });
    expect(orders.totals.orders).toBe(2);
    expect(orders.totals.collectedSales).toBe(15);
    expect(orders.byStatus[0]).toEqual({ status: 'creada', orders: 0, total: 0 });
    expect(orders.daily[0].pending).toBe(0);
    expect(adaptHomeOrdersFromBackend(null).totals.orders).toBe(0);
  });

  it('debe cubrir ramas de inventario, logística y equipo', () => {
    expect(adaptHomeInventoryFromBackend(null).totalSkus).toBe(0);
    const inventory = adaptHomeInventoryFromBackend([
      null,
      { stock: 4 },
      { nombre: 'Sin stock', sku: 'S-0', disponible: 0, estado: 'disponible' },
      { nombre: 'A', sku: 'A', disponible: 1, estado: 'agotado' },
      { nombre: 'B', sku: 'B', disponible: 0 },
      { nombre: 'C', sku: 'C', disponible: 0 },
      { nombre: 'D', sku: 'D', disponible: 0 },
      { nombre: 'E', sku: 'E', disponible: 0 },
    ]);
    expect(inventory.totalSkus).toBe(7);
    expect(inventory.outOfStock).toBe(6);
    expect(inventory.outOfStockItems).toHaveLength(5);
    expect(inventory.outOfStockItems[0].name).toBe('Sin stock');

    expect(adaptHomeLogisticsFromBackend(null).total).toBe(0);
    const logistics = adaptHomeLogisticsFromBackend([
      null,
      { estado: 'en_transito' },
      { estado: 'entregado' },
      { estado: 'cancelado' },
      { estado: 'devuelto' },
      { status: 'otro' },
    ]);
    expect(logistics).toEqual({
      total: 5,
      inPreparation: 0,
      inTransit: 1,
      delivered: 1,
      cancelled: 1,
      returned: 1,
    });

    expect(adaptHomeTeamFromBackend(null, null)).toEqual({
      stores: 0,
      pendingSettlements: 0,
      settlementsAmount: 0,
      latestSettlementCount: 0,
    });
    const team = adaptHomeTeamFromBackend(
      {},
      {
        data: [
          null,
          { estado: 'pendiente', monto: '12.5' },
          { estado: 'pendiente', monto: 7 },
          { estado: 'pagado', monto_cents: 1000 },
          { estado: 'PENDIENTE' },
        ],
      },
    );
    expect(team.pendingSettlements).toBe(3);
    expect(team.settlementsAmount).toBe(19.5);
  });

  it('debe cubrir todas las ramas financieras y de alertas/KPIs', () => {
    const finance = buildHomeFinanceData(
      {
        movements: [movement({ status: 'anulado' })],
        accounts: [account, { ...account, id: 'acc-2', balance: 50 }],
        expenses: [expense({ date: '2026-11-01' }), expense({ status: 'cancelado', amount: 500 })],
        purchases: [
          purchase,
          { ...purchase, id: 'pur-2', status: 'anulada', total: 999 },
          { ...purchase, id: 'pur-3', date: '2026-11-01', total: 50 },
        ],
        payables: [
          payable({ dueDate: '' }),
          payable({ id: 'pay-3', status: 'pagada' }),
          payable({ id: 'pay-4', dueDate: '2026-12-30' }),
          payable({ id: 'pay-5', dueDate: '2026-12-01', amount: 25 }),
        ],
      },
      NOW,
    );
    expect(finance.banksCount).toBe(2);
    expect(finance.purchasesMonth).toBe(200);
    expect(finance.payablesPending).toBe(325);
    expect(finance.payablesOverdueCount).toBe(1);

    const alerts = buildHomeAlerts({
      orders: null,
      finance: { ...finance, cashAvailable: -1 },
      inventory: null,
      logistics: {
        total: 1,
        inPreparation: 0,
        inTransit: 0,
        delivered: 0,
        cancelled: 1,
        returned: 1,
      },
      team: { stores: 0, pendingSettlements: 1, settlementsAmount: 0, latestSettlementCount: 1 },
    });
    expect(alerts.map((alert) => alert.id)).toEqual([
      'cash-negative',
      'payables-overdue',
      'logistics-issues',
      'settlements-pending',
    ]);
    expect(
      buildHomeAlerts({
        orders: null,
        finance: null,
        inventory: null,
        logistics: null,
        team: null,
      }),
    ).toEqual([]);

    const emptyKpis = buildHomeKpis({ commercial: null, orders: null, finance: null });
    expect(emptyKpis.every((kpi) => kpi.value === 0 || kpi.value === '0% retención mes 1')).toBe(
      true,
    );
    const negativeKpis = buildHomeKpis({
      commercial: null,
      orders: null,
      finance: { ...finance, cashAvailable: -5 },
    });
    expect(negativeKpis.find((kpi) => kpi.testId === 'home-kpi-cash')?.tone).toBe('red');
    expect(
      buildHomeAlerts({
        orders: null,
        finance: { ...finance, cashAvailable: 10, payablesOverdueCount: 0 },
        inventory: null,
        logistics: null,
        team: null,
      }),
    ).toEqual([]);
    expect(buildSalesChart([])).toEqual([]);
    expect(buildBusinessBars([])).toEqual([]);
    expect(buildExpenseBars([])).toEqual([]);
    expect(buildStatusBars([])).toEqual([]);
    expect(buildRetentionBars([])).toEqual([]);
    expect(buildRetentionBars([{ period: '2026-10', clients: 1, months: [] }])[0].value).toBe(0);
  });
});
