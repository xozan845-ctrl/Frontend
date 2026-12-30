import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import CompanyDashboardComponent from './company-dashboard.component';
import { AuthStore } from '../../../auth/public-api';
import { NavigationStore } from '@domains/navigation/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyHomeStore } from '../../state/company-home/company-home.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { CapabilityModuleGroup } from '@core/workspace/models/capability-module.model';
import type { User } from '@domains/session/public-api';
import type { HomeAlert, HomeKpi, HomeSection } from '../../models/company-home.model';

const loadedSection = <T>(data: T): HomeSection<T> => ({
  status: 'ready',
  data,
  error: null,
});

const dashboardGroups: CapabilityModuleGroup[] = [
  {
    section: 'operacion',
    label: 'Negocio · Operación',
    items: [
      {
        id: 'company.sales',
        label: 'Ventas',
        icon: 'fa-solid fa-cart-shopping',
        link: '/app/empresa/ventas',
        testId: 'company-nav-ventas',
        workspace: 'company',
        section: 'operacion',
        status: 'ready',
      },
    ],
  },
];

const kpis: HomeKpi[] = [
  {
    testId: 'home-kpi-sales',
    label: 'Ventas cobradas',
    value: 1200,
    money: true,
    hint: '3 pedidos cobrados',
    icon: 'fa-solid fa-sack-dollar',
    tone: 'emerald',
  },
  {
    testId: 'home-kpi-orders',
    label: 'Pedidos',
    value: 3,
    money: false,
    hint: '0 por confirmar',
    icon: 'fa-solid fa-receipt',
    tone: 'accent',
  },
];

const alerts: HomeAlert[] = [
  {
    id: 'orders-pending',
    severity: 'medium',
    title: 'Ventas por confirmar',
    detail: '1 pedido espera confirmación.',
    link: '/app/empresa/ventas',
  },
];

describe('CompanyDashboardComponent', () => {
  const user = signal<User | null>({
    id: 'u-1',
    name: 'Ana',
    email: 'ana@test',
    role: 'empresario',
    tenantId: 'e-1',
  });
  const auth = {
    user: user.asReadonly(),
    isCompanyOwner: () => user()?.role === 'empresario',
  };
  const groupsSignal = signal<CapabilityModuleGroup[]>(dashboardGroups);
  const navigation = {
    companyDashboardGroups: groupsSignal.asReadonly(),
  };
  const businessContext = {
    activeBusinessName: signal('Negocio principal').asReadonly(),
    options: signal([{ id: 'n-1', label: 'Negocio principal' }]).asReadonly(),
  };
  const period = signal('month');
  const loading = signal(false);
  const hasAnyData = signal(true);
  const commercial = signal<HomeSection<unknown>>(
    loadedSection({
      totals: {
        orders: 1,
        uniqueClients: 1,
        sales: 1000,
        commissions: 100,
        margin: 900,
        averageTicket: 1000,
      },
      evolution: [{ period: '2026-12', orders: 1, sales: 1000 }],
      businesses: [
        {
          id: 'n-1',
          name: 'Negocio principal',
          orders: 1,
          uniqueClients: 1,
          sales: 1000,
          margin: 900,
        },
      ],
      retention: { cohorts: 1, clients: 1, firstMonthPct: 50 },
      cohorts: [],
      updatedAt: '',
    }),
  );
  const orders = signal<HomeSection<unknown>>(
    loadedSection({
      totals: {
        orders: 3,
        paidOrders: 3,
        pendingOrders: 0,
        cancelledOrders: 0,
        returnedOrders: 0,
        collectedSales: 1200,
        createdSales: 1200,
        averageTicket: 400,
        uniqueClients: 2,
      },
      byStatus: [{ status: 'pagada', orders: 3, total: 1200 }],
      daily: [
        { date: '2026-12-01', orders: 1, sales: 400, pending: 0 },
        { date: '2026-12-02', orders: 2, sales: 800, pending: 0 },
      ],
      updatedAt: '',
    }),
  );
  const kpiSignal = signal(kpis);
  const alertSignal = signal(alerts);
  const store = {
    period: period.asReadonly(),
    periodLabel: signal('Mes').asReadonly(),
    loading: loading.asReadonly(),
    hasAnyData: hasAnyData.asReadonly(),
    commercial: commercial.asReadonly(),
    orders: orders.asReadonly(),
    finance: signal({ status: 'loading', data: null, error: null }).asReadonly(),
    inventory: signal({ status: 'idle', data: null, error: null }).asReadonly(),
    logistics: signal({ status: 'idle', data: null, error: null }).asReadonly(),
    team: signal({ status: 'idle', data: null, error: null }).asReadonly(),
    commercialData: computed(() => commercial().data),
    ordersData: computed(() => orders().data),
    financeData: computed(() => null),
    inventoryData: computed(() => null),
    logisticsData: computed(() => null),
    teamData: computed(() => null),
    kpis: kpiSignal.asReadonly(),
    alerts: alertSignal.asReadonly(),
    salesChart: signal([{ label: '12-01', value: 400 }]).asReadonly(),
    salesForecast: signal([{ label: '12-02', value: 450 }]).asReadonly(),
    evolutionChart: signal([{ label: '2026-12', value: 1000 }]).asReadonly(),
    businessDonut: signal({
      segments: [{ label: 'Negocio principal', value: 1000, share: 100 }],
      total: 1000,
    }).asReadonly(),
    collectionGauge: signal({ percent: 75, detail: '3 de 4 pedidos cobrados' }).asReadonly(),
    businessBars: signal([{ label: 'Negocio principal', value: 1000 }]).asReadonly(),
    expenseBars: signal([]).asReadonly(),
    statusBars: signal([{ label: 'pagada', value: 3 }]).asReadonly(),
    retentionBars: signal([]).asReadonly(),
    load: vi.fn(),
    refresh: vi.fn(),
    setPeriod: vi.fn((value: 'today' | '7d' | '30d' | 'month') => period.set(value)),
  };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: auth },
        { provide: NavigationStore, useValue: navigation },
        { provide: BusinessContextStore, useValue: businessContext },
        { provide: CompanyHomeStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyDashboardComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    period.set('month');
    loading.set(false);
    hasAnyData.set(true);
    groupsSignal.set(dashboardGroups);
    user.set({
      id: 'u-1',
      name: 'Ana',
      email: 'ana@test',
      role: 'empresario',
      tenantId: 'e-1',
    });
    commercial.set(
      loadedSection({
        totals: {
          orders: 1,
          uniqueClients: 1,
          sales: 1000,
          commissions: 100,
          margin: 900,
          averageTicket: 1000,
        },
        evolution: [{ period: '2026-12', orders: 1, sales: 1000 }],
        businesses: [],
        retention: { cohorts: 1, clients: 1, firstMonthPct: 50 },
        cohorts: [],
        updatedAt: '',
      }),
    );
    orders.set(
      loadedSection({
        totals: {
          orders: 3,
          paidOrders: 3,
          pendingOrders: 0,
          cancelledOrders: 0,
          returnedOrders: 0,
          collectedSales: 1200,
          createdSales: 1200,
          averageTicket: 400,
          uniqueClients: 2,
        },
        byStatus: [{ status: 'pagada', orders: 3, total: 1200 }],
        daily: [{ date: '2026-12-01', orders: 1, sales: 400, pending: 0 }],
        updatedAt: '',
      }),
    );
    kpiSignal.set(kpis);
    alertSignal.set(alerts);
    TestBed.resetTestingModule();
  });

  it('debe mostrar KPIs, gráficos, secciones y alertas cuando hay datos', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('h1')?.textContent).toContain('Hola, Ana');
    expect(host.textContent).toContain('Negocio principal');
    expect(host.querySelector('[data-testid="home-kpi-sales"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="home-sales-section"] svg')).not.toBeNull();
    expect(
      host.querySelector('[data-testid="home-sales-section"] polyline.chart-line-projected'),
    ).not.toBeNull();
    expect(host.querySelector('[data-testid="home-businesses-section"] svg')).not.toBeNull();
    expect(host.querySelector('[data-testid="home-history-section"] svg')).not.toBeNull();
    expect(host.querySelector('[data-testid="home-collection-section"] svg')).not.toBeNull();
    expect(host.textContent).toContain('ayer, hoy y mañana');
    expect(host.querySelector('[data-testid="home-alert-orders-pending"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="home-finance-section"]')).not.toBeNull();
  });

  it('debe mostrar esqueleto de carga cuando aún no hay datos', async () => {
    loading.set(true);
    hasAnyData.set(false);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[data-testid="home-kpi-skeleton"]')).not.toBeNull();
  });

  it('debe permitir cambiar el periodo y refrescar', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLButtonElement>('[data-testid="home-period-7d"]')?.click();
    host.querySelector<HTMLButtonElement>('[data-testid="home-refresh"]')?.click();
    expect(store.setPeriod).toHaveBeenCalledWith('7d');
    expect(store.refresh).toHaveBeenCalled();
  });

  it('debe mostrar el error de una sección sin ocultar las demás', async () => {
    orders.set({ status: 'error', data: null, error: 'Sin conexión' });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="home-sales-error"]')?.textContent).toContain(
      'Sin conexión',
    );
    expect(host.querySelector('[data-testid="home-businesses-section"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="home-collection-section"]')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('[data-testid="home-sales-error"] button')?.click();
    expect(store.refresh).toHaveBeenCalled();
  });

  it('debe mostrar vacío de actividad cuando no hay ventas', async () => {
    orders.set(
      loadedSection({
        totals: {
          orders: 0,
          paidOrders: 0,
          pendingOrders: 0,
          cancelledOrders: 0,
          returnedOrders: 0,
          collectedSales: 0,
          createdSales: 0,
          averageTicket: 0,
          uniqueClients: 0,
        },
        byStatus: [],
        daily: [],
        updatedAt: '',
      }),
    );
    commercial.set(
      loadedSection({
        totals: {
          orders: 0,
          uniqueClients: 0,
          sales: 0,
          commissions: 0,
          margin: 0,
          averageTicket: 0,
        },
        evolution: [],
        businesses: [],
        retention: { cohorts: 0, clients: 0, firstMonthPct: 0 },
        cohorts: [],
        updatedAt: '',
      }),
    );
    const fixture = await setup();
    expect(
      fixture.nativeElement.querySelector('[data-testid="home-empty-activity"]'),
    ).not.toBeNull();
  });

  it('debe ofrecer el alta de empresa cuando el propietario no tiene tenant', async () => {
    groupsSignal.set([]);
    user.set({ id: 'u-3', name: 'Nuevo', email: 'nuevo@test', role: 'empresario' });
    const fixture = await setup();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-onboarding"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-empty"]'),
    ).toBeNull();
  });

  it('debe mostrar el vacío cuando no hay módulos disponibles', async () => {
    groupsSignal.set([]);
    const fixture = await setup();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-empty"]'),
    ).not.toBeNull();
  });

  it('debe explicar el alcance al personal delegado', async () => {
    user.set({
      id: 'u-2',
      name: 'Luis',
      email: 'luis@test',
      role: 'operativo',
      tenantId: 'e-1',
      negocioId: 'n-1',
      rolEmpresaId: 'r-1',
      permissions: ['ordenes.leer'],
    });
    const fixture = await setup();
    expect(fixture.nativeElement.textContent).toContain('Hola, Luis');
    expect(fixture.nativeElement.textContent).toContain('Tu acceso depende');
  });
});
