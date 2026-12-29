import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_ACCOUNTING_REPOSITORY } from '../../repositories/company-accounting.repository';
import { CompanyAccountingStore } from './company-accounting.store';
import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  LedgerAccount,
  LedgerBook,
  ProjectionSummary,
} from '../../models/company-accounting.model';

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
  movements: [],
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
  name: 'Plan',
  horizonMonths: 12,
  createdAt: '2026-12-01T00:00:00.000Z',
};
const BREAK_EVEN: BreakEven = { cashBreakEven: 1000, ordersBreakEven: 20, safetyMargin: [] };

describe('CompanyAccountingStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listAccounts: vi.fn(() => of([ACCOUNT])),
    createAccount: vi.fn(() => of({ ...ACCOUNT, code: '1102', name: 'Banco' })),
    listJournals: vi.fn(() => of([JOURNAL])),
    createJournal: vi.fn(() => of(JOURNAL)),
    annulJournal: vi.fn(() => of({ ...JOURNAL, status: 'anulado' })),
    getLedger: vi.fn(() => of(LEDGER)),
    getDashboard: vi.fn(() => of(DASHBOARD)),
    listProjections: vi.fn(() => of([PROJECTION])),
    getBreakEven: vi.fn(() => of(BREAK_EVEN)),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        CompanyAccountingStore,
        { provide: COMPANY_ACCOUNTING_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyAccountingStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar cuentas, asientos, tablero y proyecciones', async () => {
    const store = setup();
    await store.load();

    expect(store.accounts()).toHaveLength(1);
    expect(store.journals()).toHaveLength(1);
    expect(store.ledger()).toEqual(LEDGER);
    expect(store.dashboard()?.kpis.gmv).toBe(2300);
    expect(store.projections()).toHaveLength(1);
    expect(store.breakEven()).toEqual(BREAK_EVEN);
    expect(store.selectedAccount()).toBe('1101');
  });

  it('debe crear cuenta, asiento y anular', async () => {
    const store = setup();
    await store.load();

    expect(
      (
        await store.createAccount({
          code: '1102',
          name: 'Banco',
          type: 'ACTIVO',
          nature: 'DEUDORA',
        })
      ).ok,
    ).toBe(true);
    expect(store.accounts()[0].name).toBe('Banco');

    expect(
      (
        await store.createJournal({
          date: '2026-12-09',
          concept: 'Aporte',
          debitAccount: '1101',
          creditAccount: '3101',
          amount: 100,
        })
      ).ok,
    ).toBe(true);
    expect(store.journals()).toHaveLength(2);
    expect((await store.annulJournal('j-1')).ok).toBe(true);
    expect(store.journals().find((item) => item.id === 'j-1')?.status).toBe('anulado');
  });

  it('debe funcionar sin cuentas seleccionadas', async () => {
    repo.listAccounts.mockReturnValueOnce(of([]));
    const store = setup();
    await store.load();

    expect(store.selectedAccount()).toBe('');
    expect(
      (
        await store.createJournal({
          date: '2026-12-09',
          concept: 'Aporte',
          debitAccount: '1',
          creditAccount: '2',
          amount: 10,
        })
      ).ok,
    ).toBe(true);
  });

  it('debe conservar contabilidad si el tablero global no está disponible', async () => {
    repo.getDashboard.mockReturnValueOnce(throwError(() => new Error('prohibido')));
    repo.listProjections.mockReturnValueOnce(throwError(() => new Error('prohibido')));
    const store = setup();
    await store.load();
    expect(store.accounts()).toHaveLength(1);
    expect(store.journals()).toHaveLength(1);
    expect(store.dashboard()).toBeNull();
    expect(store.projections()).toEqual([]);
    expect(store.error()).toBeNull();
  });

  it('debe reportar errores', async () => {
    repo.listAccounts.mockReturnValueOnce(throwError(() => new Error('sin cuentas')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin cuentas');

    repo.getLedger.mockReturnValueOnce(throwError(() => new Error('sin libro')));
    await store.selectAccount('1101');
    expect(store.error()).toBe('sin libro');

    repo.createAccount.mockReturnValueOnce(throwError(() => new Error('falló cuenta')));
    expect(
      (await store.createAccount({ code: '1', name: 'X', type: 'ACTIVO', nature: 'DEUDORA' })).ok,
    ).toBe(false);

    repo.createJournal.mockReturnValueOnce(throwError(() => new Error('falló asiento')));
    expect(
      (
        await store.createJournal({
          date: '2026-12-09',
          concept: 'X',
          debitAccount: '1',
          creditAccount: '2',
          amount: 1,
        })
      ).ok,
    ).toBe(false);

    repo.annulJournal.mockReturnValueOnce(throwError(() => new Error('falló anular')));
    expect((await store.annulJournal('j-1')).ok).toBe(false);
  });
});
