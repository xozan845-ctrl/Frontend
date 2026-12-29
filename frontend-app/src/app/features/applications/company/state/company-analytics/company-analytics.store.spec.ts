import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_ANALYTICS_REPOSITORY } from '../../repositories/company-analytics.repository';
import { CompanyAnalyticsStore } from './company-analytics.store';

describe('CompanyAnalyticsStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    getBusinessAnalytics: vi.fn(() =>
      of({
        totals: {
          orders: 2,
          uniqueClients: 2,
          sales: 2300,
          commissions: 276,
          margin: 2024,
          averageTicket: 1150,
        },
        businesses: [],
        evolution: [],
      }),
    ),
    getRetention: vi.fn(() => of({ firstMonth: 50, cohorts: 1 })),
    listSettlements: vi.fn(() =>
      of([
        {
          id: 'l-1',
          businessId: 'n-1',
          periodStart: '2026-12-01',
          periodEnd: '2026-12-15',
          amount: 276,
          status: 'pendiente',
          createdAt: '',
        },
      ]),
    ),
    listBusinessReports: vi.fn(() =>
      of([
        {
          businessId: 'n-1',
          businessName: 'Tienda',
          orders: 2,
          sales: 2300,
          commissions: 276,
          entrepreneur: 2024,
        },
      ]),
    ),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        CompanyAnalyticsStore,
        { provide: COMPANY_ANALYTICS_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyAnalyticsStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar analítica y derivar totales', async () => {
    const store = setup();
    await store.load();

    expect(store.totals().sales).toBe(2300);
    expect(store.retention().firstMonth).toBe(50);
    expect(store.settlementsTotal()).toBe(276);
    expect(store.pendingSettlements()).toBe(1);
    expect(store.reports()).toHaveLength(1);
  });

  it('debe conservar la analítica si una sección secundaria falla', async () => {
    repo.listSettlements.mockReturnValueOnce(throwError(() => new Error('sin liquidaciones')));
    const store = setup();
    await store.load();
    expect(store.totals().sales).toBe(2300);
    expect(store.settlements()).toEqual([]);
    expect(store.error()).toBe('sin liquidaciones');
  });

  it('debe reportar errores', async () => {
    repo.getBusinessAnalytics.mockReturnValueOnce(throwError(() => new Error('sin analítica')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin analítica');
    expect(notification.showError).toHaveBeenCalledWith('sin analítica');

    repo.getBusinessAnalytics.mockReturnValueOnce(throwError(() => new Error('')));
    await store.load();
    expect(store.error()).toBe('No se pudo cargar la analítica.');
  });
});
