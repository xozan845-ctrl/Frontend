import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { CompanyAccountingStore } from '../../state/company-accounting/company-accounting.store';
import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  LedgerAccount,
  LedgerBook,
  ProjectionSummary,
} from '../../models/company-accounting.model';
import CompanyAccountingComponent from './company-accounting.component';

const ACCOUNT: LedgerAccount = {
  code: '1101',
  name: 'Caja',
  type: 'ACTIVO',
  nature: 'DEUDORA',
  level: 3,
  status: 'activa',
};
const JOURNAL: JournalEntry = {
  id: 'j-1',
  date: '2026-12-09',
  concept: 'Aporte',
  type: 'MANUAL',
  currency: 'NIO',
  status: 'registrado',
  createdBy: 'u-1',
  createdAt: '2026-12-09T12:00:00.000Z',
  debit: 100,
  credit: 100,
  lines: [],
};
const LEDGER: LedgerBook = {
  account: ACCOUNT,
  openingBalance: 0,
  closingBalance: 100,
  movements: [{ date: '2026-12-09', concept: 'Aporte', debit: 100, credit: 0 }],
};
const DASHBOARD: FinancialDashboard = {
  period: '2026-12',
  kpis: {
    period: '2026-12',
    gmv: 2300,
    paidOrders: 1,
    deliveredOrders: 1,
    commissionIncome: 276,
    returns: 0,
    activeSellers: 1,
  },
  alerts: [],
};
const PROJECTION: ProjectionSummary = {
  id: 'p-1',
  name: 'Plan 2027',
  horizonMonths: 12,
  createdAt: '2026-12-01T00:00:00.000Z',
};
const BREAK_EVEN: BreakEven = { cashBreakEven: 1000, ordersBreakEven: 20, safetyMargin: [] };

describe('CompanyAccountingComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    accounts: signal([ACCOUNT]),
    journals: signal([JOURNAL]),
    ledger: signal(LEDGER),
    dashboard: signal(DASHBOARD),
    projections: signal([PROJECTION]),
    breakEven: signal(BREAK_EVEN),
    selectedAccount: signal('1101'),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    activeAccounts: signal([ACCOUNT]),
    totalDebit: signal(100),
    totalCredit: signal(100),
    alertCount: signal(0),
    load: vi.fn(),
    selectAccount: vi.fn(() => Promise.resolve()),
    createAccount: vi.fn(() => Promise.resolve({ ok: true })),
    createJournal: vi.fn(() => Promise.resolve({ ok: true })),
    annulJournal: vi.fn(() => Promise.resolve({ ok: true })),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyAccountingComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: CompanyAccountingStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyAccountingComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe listar cuentas y crear una', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="company-accounting-page"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="accounting-account-row"]').length).toBe(1);

    (host.querySelector('[data-testid="account-code"]') as HTMLInputElement).value = '1102';
    (host.querySelector('[data-testid="account-code"]') as HTMLInputElement).dispatchEvent(
      new Event('input'),
    );
    (host.querySelector('[data-testid="account-name"]') as HTMLInputElement).value = 'Banco';
    (host.querySelector('[data-testid="account-name"]') as HTMLInputElement).dispatchEvent(
      new Event('input'),
    );
    (host.querySelector('[data-testid="account-save"]') as HTMLButtonElement).click();
    await Promise.resolve();

    expect(store.createAccount).toHaveBeenCalled();
  });

  it('debe listar asientos y anular', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="accounting-tab-asientos"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="accounting-journal-row"]').length).toBe(1);

    (host.querySelector('[data-testid="accounting-annul-j-1"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.annulJournal).toHaveBeenCalledWith('j-1');
  });

  it('debe validar los formularios antes de guardar', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    await component.createAccount();
    expect(store.createAccount).not.toHaveBeenCalled();

    await component.createJournal();
    expect(store.createJournal).not.toHaveBeenCalled();

    component.journalForm.setValue({
      date: '2026-12-09',
      concept: 'Aporte',
      debitAccount: '1101',
      creditAccount: '1101',
      amount: 100,
    });
    await component.createJournal();
    expect(store.createJournal).not.toHaveBeenCalled();
  });

  it('debe autogenerar el código de cuenta desde el nombre y respetar edición manual', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;

    component.accountForm.controls.name.setValue('Caja General');
    fixture.detectChanges();
    const generated = component.accountForm.controls.code.value;
    expect(generated).toMatch(/^\d{6}$/);
    expect((host.querySelector('[data-testid="account-code"]') as HTMLInputElement).value).toBe(
      generated,
    );

    component.accountForm.controls.code.setValue('1101');
    component.accountForm.controls.name.setValue('Banco');
    expect(component.accountForm.controls.code.value).toBe('1101');
  });

  it('debe mostrar el libro mayor y las proyecciones', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="accounting-tab-libro"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="ledger-movement-row"]').length).toBe(1);

    (
      host.querySelector('[data-testid="accounting-tab-proyecciones"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="accounting-kpi-gmv"]')?.textContent).toContain('C$');
    expect(host.querySelectorAll('[data-testid="accounting-projection-row"]').length).toBe(1);
  });
});
