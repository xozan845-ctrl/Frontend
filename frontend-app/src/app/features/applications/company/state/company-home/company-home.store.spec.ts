import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import type { HomeOrdersData } from '../../models/company-home.model';
import { CompanyHomeStore } from './company-home.store';
import { COMPANY_HOME_REPOSITORY } from '../../repositories/company-home.repository';

const commercial = {
  totals: {
    orders: 1,
    uniqueClients: 1,
    sales: 100,
    commissions: 10,
    margin: 90,
    averageTicket: 100,
  },
  evolution: [{ period: '2026-12', orders: 1, sales: 100 }],
  businesses: [],
  retention: { cohorts: 0, clients: 0, firstMonthPct: 0 },
  cohorts: [],
  updatedAt: '',
};
const orders = {
  totals: {
    orders: 1,
    paidOrders: 1,
    pendingOrders: 0,
    cancelledOrders: 0,
    returnedOrders: 0,
    collectedSales: 100,
    createdSales: 100,
    averageTicket: 100,
    uniqueClients: 1,
  },
  byStatus: [{ status: 'pagada', orders: 1, total: 100 }],
  daily: [{ date: '2026-12-01', orders: 1, sales: 100, pending: 0 }],
  updatedAt: '',
};
const finance = {
  cashAvailable: 50,
  cashBalance: 50,
  banksTotal: 0,
  banksCount: 0,
  monthIncome: 0,
  monthExpense: 0,
  expensesMonth: 0,
  expensesPending: 0,
  purchasesMonth: 0,
  purchasesPending: 0,
  payablesPending: 0,
  payablesOverdue: 0,
  payablesOverdueCount: 0,
  expensesByCategory: [],
};
const inventory = { totalSkus: 1, outOfStock: 0, stockUnits: 3, outOfStockItems: [] };
const logistics = {
  total: 1,
  inPreparation: 0,
  inTransit: 1,
  delivered: 0,
  cancelled: 0,
  returned: 0,
};
const team = { stores: 1, pendingSettlements: 0, settlementsAmount: 0, latestSettlementCount: 0 };

describe('CompanyHomeStore', () => {
  const repo = {
    getCommercial: vi.fn(() => of(commercial)),
    getOrders: vi.fn((): Observable<HomeOrdersData> => of(orders)),
    getFinance: vi.fn(() => of(finance)),
    getInventory: vi.fn(() => of(inventory)),
    getLogistics: vi.fn(() => of(logistics)),
    getTeam: vi.fn(() => of(team)),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [CompanyHomeStore, { provide: COMPANY_HOME_REPOSITORY, useValue: repo }],
    });
    return TestBed.inject(CompanyHomeStore);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 15, 30));
    vi.clearAllMocks();
    repo.getCommercial.mockImplementation(() => of(commercial));
    repo.getOrders.mockImplementation((): Observable<HomeOrdersData> => of(orders));
    repo.getFinance.mockImplementation(() => of(finance));
    repo.getInventory.mockImplementation(() => of(inventory));
    repo.getLogistics.mockImplementation(() => of(logistics));
    repo.getTeam.mockImplementation(() => of(team));
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debe cargar todas las secciones y derivar KPIs y alertas', () => {
    const store = setup();
    store.load();
    expect(store.commercial().status).toBe('ready');
    expect(store.orders().status).toBe('ready');
    expect(store.finance().status).toBe('ready');
    expect(store.inventory().status).toBe('ready');
    expect(store.logistics().status).toBe('ready');
    expect(store.team().status).toBe('ready');
    expect(store.commercialData()).toEqual(commercial);
    expect(store.ordersData()).toEqual(orders);
    expect(store.financeData()).toEqual(finance);
    expect(store.inventoryData()).toEqual(inventory);
    expect(store.logisticsData()).toEqual(logistics);
    expect(store.teamData()).toEqual(team);
    expect(store.kpis().find((kpi) => kpi.testId === 'home-kpi-sales')?.value).toBe(100);
    expect(store.salesChart()).toHaveLength(29);
    expect(store.salesForecast()).toHaveLength(7);
    expect(store.evolutionChart()).toHaveLength(1);
    expect(store.businessDonut()).toEqual({ segments: [], total: 0 });
    expect(store.collectionGauge().percent).toBe(100);
    expect(store.hasAnyData()).toBe(true);
  });

  it('debe degradar solo la sección que falla', () => {
    repo.getFinance.mockReturnValueOnce(throwError(() => new Error('Finanzas caídas')));
    const store = setup();
    store.load();
    expect(store.finance().status).toBe('error');
    expect(store.finance().error).toBe('Finanzas caídas');
    expect(store.orders().status).toBe('ready');
    expect(store.hasAnyData()).toBe(true);
  });

  it('debe recargar al cambiar el periodo', () => {
    const store = setup();
    store.load();
    repo.getCommercial.mockClear();
    repo.getOrders.mockClear();
    store.setPeriod('month');
    expect(repo.getCommercial).not.toHaveBeenCalled();
    store.setPeriod('7d');
    expect(store.period()).toBe('7d');
    expect(repo.getCommercial).toHaveBeenCalledWith('7d');
    expect(repo.getOrders).toHaveBeenCalledWith('7d');
  });

  it('debe exponer valores por defecto antes de cargar y al reiniciar', () => {
    const store = setup();
    expect(store.loading()).toBe(false);
    expect(store.hasAnyData()).toBe(false);
    expect(store.periodLabel()).toBe('Mes');
    expect(store.salesChart()).toEqual([]);
    expect(store.salesForecast()).toEqual([]);
    expect(store.evolutionChart()).toEqual([]);
    expect(store.businessDonut()).toEqual({ segments: [], total: 0 });
    expect(store.collectionGauge()).toEqual({
      percent: 0,
      detail: 'Sin pedidos en el periodo',
    });
    expect(store.businessBars()).toEqual([]);
    expect(store.expenseBars()).toEqual([]);
    expect(store.statusBars()).toEqual([]);
    expect(store.retentionBars()).toEqual([]);
    expect(store.alerts()).toEqual([]);
    expect(store.kpis()).toHaveLength(8);
    store.setPeriod('today');
    expect(store.periodLabel()).toBe('Hoy');
    store.reset();
    expect(store.period()).toBe('month');
    expect(store.orders().status).toBe('idle');
  });

  it('debe refrescar y usar el mensaje de respaldo si el error viene vacío', () => {
    repo.getInventory.mockReturnValueOnce(throwError(() => new Error('')));
    const store = setup();
    store.load();
    expect(store.inventory().error).toBe('No se pudo cargar el inventario.');
    store.refresh();
    expect(repo.getOrders).toHaveBeenCalledTimes(2);
    expect(store.loading()).toBe(false);
  });

  it('debe marcar las secciones en carga mientras espera las respuestas', () => {
    const pending = new Subject<HomeOrdersData>();
    repo.getOrders.mockReturnValueOnce(pending);
    const store = setup();
    store.load();
    expect(store.loading()).toBe(true);
    expect(store.orders().status).toBe('loading');
    expect(store.commercial().status).toBe('loading');
    pending.next(orders);
    pending.complete();
    expect(store.loading()).toBe(false);
    expect(store.orders().status).toBe('ready');
  });
});
