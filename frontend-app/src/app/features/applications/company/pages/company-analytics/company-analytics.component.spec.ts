import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { CompanyAnalyticsStore } from '../../state/company-analytics/company-analytics.store';
import CompanyAnalyticsComponent from './company-analytics.component';

describe('CompanyAnalyticsComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    analytics: signal({
      totals: {
        orders: 2,
        uniqueClients: 2,
        sales: 2300,
        commissions: 276,
        margin: 2024,
        averageTicket: 1150,
      },
      businesses: [
        {
          id: 'n-1',
          name: 'Tienda Demo',
          orders: 2,
          uniqueClients: 2,
          sales: 2300,
          commissions: 276,
          margin: 2024,
          averageTicket: 1150,
        },
      ],
      evolution: [{ period: '2026-12', orders: 2, sales: 2300 }],
    }),
    retention: signal({ firstMonth: 50, cohorts: 1 }),
    settlements: signal([
      {
        id: 'l-1',
        businessId: 'n-1',
        periodStart: '2026-12-01',
        periodEnd: '2026-12-15',
        amount: 276,
        status: 'pendiente',
        createdAt: '2026-12-15T00:00:00.000Z',
      },
    ]),
    reports: signal([
      {
        businessId: 'n-1',
        businessName: 'Tienda Demo',
        orders: 2,
        sales: 2300,
        commissions: 276,
        entrepreneur: 2024,
      },
    ]),
    totals: signal({
      orders: 2,
      uniqueClients: 2,
      sales: 2300,
      commissions: 276,
      margin: 2024,
      averageTicket: 1150,
    }),
    settlementsTotal: signal(276),
    pendingSettlements: signal(1),
    loading: signal(false),
    error: signal<string | null>(null),
    load: vi.fn(),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyAnalyticsComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: CompanyAnalyticsStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyAnalyticsComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe mostrar KPIs, negocios, evolución, liquidaciones y reportes', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="company-analytics-page"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="analytics-kpi-sales"]')?.textContent).toContain('C$');
    expect(host.querySelector('[data-testid="analytics-kpi-retention"]')?.textContent).toContain(
      '50',
    );
    expect(host.querySelectorAll('[data-testid="analytics-business-row"]').length).toBe(1);
    expect(host.querySelectorAll('[data-testid="analytics-evolution-row"]').length).toBe(1);
    expect(host.querySelectorAll('[data-testid="analytics-settlement-row"]').length).toBe(1);
    expect(host.querySelectorAll('[data-testid="analytics-report-row"]').length).toBe(1);
  });
});
