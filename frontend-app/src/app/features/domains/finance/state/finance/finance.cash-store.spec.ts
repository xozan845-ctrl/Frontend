import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  buildCashClosurePreview,
  cashToday,
  type CashClosure,
  type CashMovement,
  type CashPaymentMethod,
  type CashTransfer,
  type CreateCashMovementPayload,
  type PettyCashMovement,
} from '../../public-api';
import { FINANCE_REPOSITORY } from '../../repositories/finance.repository';
import { FinanceStore } from './finance.store';

function localDate(daysAgo = 0): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function movement(overrides: Partial<CashMovement> = {}): CashMovement {
  return {
    id: `cash-${Math.random().toString(36).slice(2, 8)}`,
    date: localDate(),
    createdAt: new Date().toISOString(),
    type: 'ingreso',
    concept: 'Movimiento',
    amount: 100,
    currency: 'NIO',
    originalAmount: 100,
    exchangeRate: 1,
    paymentMethod: 'efectivo',
    category: 'aporte',
    source: 'manual',
    status: 'completado',
    reference: '',
    observations: '',
    ...overrides,
  };
}

function method(overrides: Partial<CashPaymentMethod> = {}): CashPaymentMethod {
  return {
    id: 'method-1',
    name: 'Cheque',
    kind: 'cheque',
    icon: 'money-check',
    active: true,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function closure(overrides: Partial<CashClosure> = {}): CashClosure {
  return {
    id: 'closure-1',
    date: cashToday(),
    openingBalance: 0,
    income: 0,
    expense: 0,
    expectedBalance: 0,
    countedBalance: 0,
    difference: 0,
    movementsCount: 0,
    notes: '',
    closedAt: new Date().toISOString(),
    ...overrides,
  };
}

function pettyMovement(overrides: Partial<PettyCashMovement> = {}): PettyCashMovement {
  return {
    id: `petty-${Math.random().toString(36).slice(2, 8)}`,
    date: localDate(),
    type: 'gasto',
    concept: 'Café',
    amount: 10,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function transfer(overrides: Partial<CashTransfer> = {}): CashTransfer {
  return {
    id: 'transfer-1',
    date: cashToday(),
    fromId: 'cash',
    fromLabel: 'Caja',
    fromKind: 'cash',
    toId: 'bank-1',
    toLabel: 'BAC',
    toKind: 'bank',
    amount: 250,
    concept: 'Depósito',
    notes: '',
    status: 'completado',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('FinanceStore — caja', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  let cashState: CashMovement[] = [];
  let transferState: CashTransfer[] = [];

  const repo = {
    listCashMovements: vi.fn(() => of([...cashState])),
    createCashMovement: vi.fn((payload: CreateCashMovementPayload) => {
      const created = movement({
        date: payload.date,
        type: payload.type,
        concept: payload.concept,
        amount: payload.amount,
        paymentMethod: payload.paymentMethod,
        category: payload.category ?? 'otro',
        source: payload.source ?? 'manual',
      });
      cashState = [created, ...cashState];
      return of(created);
    }),
    annulCashMovement: vi.fn((id: string) => of(movement({ id, status: 'anulado' }))),
    removeCashMovement: vi.fn(() => of(undefined)),
    listPaymentMethods: vi.fn(() => of([] as CashPaymentMethod[])),
    createPaymentMethod: vi.fn(() => of(method())),
    updatePaymentMethod: vi.fn((id: string, changes: Record<string, unknown>) =>
      of(method({ id, active: changes['active'] !== false })),
    ),
    removePaymentMethod: vi.fn(() => of(undefined)),
    listClosures: vi.fn(() => of([] as CashClosure[])),
    createClosure: vi.fn((payload: { date: string; countedBalance: number; notes?: string }) => {
      const preview = buildCashClosurePreview(cashState, cashToday());
      return of(
        closure({
          date: payload.date,
          openingBalance: preview.openingBalance,
          income: preview.income,
          expense: preview.expense,
          expectedBalance: preview.expectedBalance,
          countedBalance: payload.countedBalance,
          difference: payload.countedBalance - preview.expectedBalance,
          movementsCount: preview.movementsCount,
          notes: payload.notes ?? '',
        }),
      );
    }),
    getPettyFund: vi.fn(() =>
      of({ amount: 0, responsible: '', updatedAt: new Date().toISOString() }),
    ),
    savePettyFund: vi.fn((amount: number, responsible: string) =>
      of({ amount, responsible, updatedAt: new Date().toISOString() }),
    ),
    listPettyMovements: vi.fn(() => of([] as PettyCashMovement[])),
    createPettyMovement: vi.fn((payload: Partial<PettyCashMovement>) => of(pettyMovement(payload))),
    listTransfers: vi.fn(() => of([...transferState])),
    createTransfer: vi.fn((payload: Partial<CashTransfer>) => {
      const created = transfer(payload);
      transferState = [created, ...transferState];
      const linked = movement({
        id: `${created.id}-out`,
        concept: 'Transferencia',
        type: 'egreso',
        category: 'transferencia',
        source: 'transferencia',
        transferId: created.id,
      });
      cashState = [linked, ...cashState];
      return of(created);
    }),
    annulTransfer: vi.fn((id: string) => {
      const updated = transfer({ id, status: 'anulado' });
      transferState = transferState.map((item) => (item.id === id ? updated : item));
      cashState = cashState.map((item) =>
        item.transferId === id ? { ...item, status: 'anulado' as const } : item,
      );
      return of(updated);
    }),
  };

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        FinanceStore,
        { provide: NotificationService, useValue: notification },
        { provide: FINANCE_REPOSITORY, useValue: repo },
      ],
    });
    const store = TestBed.inject(FinanceStore);
    await Promise.resolve();
    await Promise.resolve();
    return store;
  };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 15, 12, 0, 0));
    vi.clearAllMocks();
    cashState = [];
    transferState = [];
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debe cargar movimientos, métodos, cierres, caja chica y transferencias del API', async () => {
    cashState = [movement({ id: 'cash-saved' })];
    repo.listPaymentMethods.mockReturnValueOnce(of([method({ id: 'method-saved' })]));
    repo.listClosures.mockReturnValueOnce(of([closure({ id: 'closure-saved' })]));
    repo.listPettyMovements.mockReturnValueOnce(of([pettyMovement({ id: 'petty-saved' })]));
    transferState = [transfer({ id: 'transfer-saved' })];
    const store = await setup();

    expect(store.cash().map((item) => item.id)).toEqual(['cash-saved']);
    expect(store.methods().map((item) => item.id)).toEqual(['method-saved']);
    expect(store.closures().map((item) => item.id)).toEqual(['closure-saved']);
    expect(store.pettyMovements().map((item) => item.id)).toEqual(['petty-saved']);
    expect(store.transfers().map((item) => item.id)).toEqual(['transfer-saved']);
    expect(store.hasMethods()).toBe(true);
  });

  it('debe administrar los métodos de pago', async () => {
    repo.listPaymentMethods.mockReturnValueOnce(of([method({ id: 'efectivo', name: 'Efectivo' })]));
    const store = await setup();

    const created = await store.addPaymentMethod({ name: 'Cheque', kind: 'cheque' });
    expect(created.ok).toBe(true);
    expect(store.methods()).toHaveLength(2);
    expect(created.method?.icon).toContain('money-check');

    expect((await store.togglePaymentMethod('method-1')).ok).toBe(true);
    expect(store.methods().find((item) => item.id === 'method-1')?.active).toBe(false);

    expect((await store.addPaymentMethod({ name: '', kind: 'otro' })).ok).toBe(false);
    expect((await store.removePaymentMethod('method-1')).ok).toBe(true);
    expect(store.methods()).toHaveLength(1);
    expect((await store.removePaymentMethod('efectivo')).ok).toBe(false);
  });

  it('no permite eliminar un método con movimientos asociados', async () => {
    repo.listPaymentMethods.mockReturnValueOnce(
      of([method({ id: 'efectivo', name: 'Efectivo' }), method({ id: 'tarjeta' })]),
    );
    const store = await setup();
    await store.addCashMovement({
      date: cashToday(),
      type: 'ingreso',
      concept: 'Cobro',
      amount: 100,
      paymentMethod: 'tarjeta',
    });

    expect((await store.removePaymentMethod('tarjeta')).ok).toBe(false);
    expect(notification.showError).not.toHaveBeenCalled();
  });

  it('debe calcular el cierre diario y bloquear duplicados o fechas distintas', async () => {
    const store = await setup();
    await store.addCashMovement({
      date: localDate(1),
      type: 'ingreso',
      concept: 'A',
      amount: 300,
      paymentMethod: 'efectivo',
    });
    await store.addCashMovement({
      date: localDate(),
      type: 'ingreso',
      concept: 'B',
      amount: 200,
      paymentMethod: 'efectivo',
    });
    await store.addCashMovement({
      date: localDate(),
      type: 'egreso',
      concept: 'C',
      amount: 50,
      paymentMethod: 'efectivo',
    });

    expect(store.closurePreview()).toMatchObject({
      openingBalance: 300,
      income: 200,
      expense: 50,
      expectedBalance: 450,
      movementsCount: 2,
    });

    expect((await store.addCashClosure({ date: localDate(1), countedBalance: 100 })).ok).toBe(
      false,
    );
    expect((await store.addCashClosure({ date: cashToday(), countedBalance: -1 })).ok).toBe(false);

    const result = await store.addCashClosure({
      date: cashToday(),
      countedBalance: 440,
      notes: 'Faltó',
    });
    expect(result.ok).toBe(true);
    expect(result.closure).toMatchObject({ difference: -10, notes: 'Faltó' });
    expect(store.hasClosures()).toBe(true);
    expect((await store.addCashClosure({ date: cashToday(), countedBalance: 440 })).ok).toBe(false);
    expect(store.closurePreview().existing?.id).toBe(result.closure?.id);
  });

  it('debe administrar el fondo y los movimientos de caja chica', async () => {
    const store = await setup();

    expect((await store.updatePettyFund(-1, '')).ok).toBe(false);
    expect((await store.updatePettyFund(1000, 'Karla')).ok).toBe(true);
    expect(store.pettyFund()).toMatchObject({ amount: 1000, responsible: 'Karla' });

    expect(
      (await store.addPettyCashMovement({ date: '', type: 'gasto', concept: '', amount: 0 })).ok,
    ).toBe(false);
    expect(
      (
        await store.addPettyCashMovement({
          date: cashToday(),
          type: 'gasto',
          concept: 'Café',
          amount: 100,
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await store.addPettyCashMovement({
          date: cashToday(),
          type: 'reposicion',
          concept: 'Reposición',
          amount: 200,
        })
      ).ok,
    ).toBe(true);
    expect(store.pettySummary()).toMatchObject({
      fund: 1000,
      replenishments: 200,
      expenses: 100,
      balance: 1100,
      movementsCount: 2,
    });
  });

  it('debe crear, anular y resumir transferencias internas', async () => {
    const store = await setup();

    expect(
      (
        await store.addCashTransfer({
          date: cashToday(),
          fromId: 'cash',
          fromLabel: 'Caja',
          fromKind: 'cash',
          toId: 'cash',
          toLabel: 'Caja',
          toKind: 'cash',
          amount: 100,
          concept: 'Interna',
        })
      ).ok,
    ).toBe(false);

    const created = await store.addCashTransfer({
      date: cashToday(),
      fromId: 'cash',
      fromLabel: 'Caja',
      fromKind: 'cash',
      toId: 'bank-1',
      toLabel: 'BAC',
      toKind: 'bank',
      amount: 250,
      concept: 'Depósito',
    });
    expect(created.ok).toBe(true);
    expect(created.transfer?.fromId).toBe('cash');
    expect(store.cash()).toHaveLength(1);
    expect(store.transferSummary()).toEqual({
      totalTransferred: 250,
      transfersCount: 1,
      cancelledCount: 0,
    });
    expect(store.transferHistory()).toHaveLength(1);

    const transferId = created.transfer!.id;
    expect((await store.annulCashTransfer('missing')).ok).toBe(false);
    expect((await store.annulCashTransfer(transferId)).ok).toBe(true);
    expect((await store.annulCashTransfer(transferId)).ok).toBe(false);
    expect(store.cash().find((item) => item.transferId === transferId)?.status).toBe('anulado');
    expect(store.transferSummary()).toEqual({
      totalTransferred: 0,
      transfersCount: 1,
      cancelledCount: 1,
    });
  });

  // regression: finance-cash-local-date — el mes local no debe perder los movimientos del día 1.
  it('debe inyectar ventas externas y combinarlas con los movimientos manuales', async () => {
    repo.listPaymentMethods.mockReturnValueOnce(of([method({ id: 'efectivo', name: 'Efectivo' })]));
    const store = await setup();
    await store.addCashMovement({
      date: localDate(),
      type: 'ingreso',
      concept: 'Manual',
      amount: 100,
      paymentMethod: 'efectivo',
    });
    store.setExternalCash([
      movement({
        id: 'sale-local-1',
        concept: 'Venta V-1',
        amount: 300,
        source: 'venta',
        category: 'venta',
        reference: 'V-1',
      }),
      movement({
        id: 'sale-local-2',
        concept: 'Venta V-2',
        amount: 200,
        source: 'venta',
        category: 'venta',
        date: localDate(1),
      }),
    ]);

    expect(store.cash()).toHaveLength(1);
    expect(store.movements()).toHaveLength(3);
    expect(store.cashKpis()).toMatchObject({
      available: 600,
      monthIncome: 600,
      otherIncome: 100,
    });
    expect(store.methodSummaries().find((item) => item.method.id === 'efectivo')?.count).toBe(3);
  });

  it('debe anular solo movimientos manuales y eliminar movimientos', async () => {
    const store = await setup();
    const created = await store.addCashMovement({
      date: cashToday(),
      type: 'ingreso',
      concept: 'Cobro',
      amount: 500,
      paymentMethod: 'efectivo',
    });
    const id = created.cashMovement!.id;

    expect((await store.annulCashMovement('missing')).ok).toBe(false);
    expect((await store.annulCashMovement(id)).ok).toBe(true);
    expect((await store.annulCashMovement(id)).ok).toBe(false);
    expect(store.cash()[0].status).toBe('anulado');
    expect(store.cashKpis().available).toBe(0);

    store.setExternalCash([movement({ id: 'sale-1', source: 'venta', category: 'venta' })]);
    expect((await store.annulCashMovement('sale-1')).ok).toBe(false);

    expect((await store.removeCashMovement(id)).ok).toBe(true);
    expect(store.cash()).toEqual([]);
  });

  it('debe filtrar, buscar y paginar el libro de caja', async () => {
    const store = await setup();
    for (let index = 0; index < 17; index += 1) {
      await store.addCashMovement({
        date: localDate(index === 0 ? 1 : 0),
        type: 'ingreso',
        concept: index === 0 ? 'Cobro especial' : `Movimiento ${index}`,
        amount: index + 1,
        paymentMethod: 'efectivo',
      });
    }

    expect(store.filteredCount()).toBe(17);
    expect(store.pageCount()).toBe(2);
    expect(store.pagedLedger()).toHaveLength(15);
    expect(store.isFirstPage()).toBe(true);

    store.nextCashPage();
    expect(store.currentPage()).toBe(2);
    expect(store.pagedLedger()).toHaveLength(2);
    expect(store.isLastPage()).toBe(true);
    store.nextCashPage();
    expect(store.currentPage()).toBe(2);
    store.previousCashPage();
    expect(store.currentPage()).toBe(1);
    store.previousCashPage();
    expect(store.currentPage()).toBe(1);
    store.setCashPage(2);
    expect(store.currentPage()).toBe(2);

    store.setCashSearch('especial');
    expect(store.filteredCount()).toBe(1);
    expect(store.filters().page).toBe(1);
    expect(store.hasFilteredCash()).toBe(true);

    store.setCashSearch('no-existe');
    expect(store.filteredCount()).toBe(0);
    expect(store.hasFilteredCash()).toBe(false);

    store.setCashPeriod('hoy');
    expect(store.filters().period).toBe('hoy');
    store.setCashPeriod('semana');
    store.setCashPeriod('año');
    store.setCashPeriod('personalizado');

    store.resetCashFilters();
    expect(store.filters()).toEqual({ period: 'mes', search: '', page: 1 });
  });

  it('debe reportar errores del API', async () => {
    const store = await setup();

    repo.listCashMovements.mockReturnValueOnce(throwError(() => new Error('sin caja')));
    await store.loadCash();
    expect(notification.showError).toHaveBeenCalledWith('sin caja');

    repo.listPaymentMethods.mockReturnValueOnce(throwError(() => new Error('sin métodos')));
    await store.loadMethods();

    repo.listClosures.mockReturnValueOnce(throwError(() => new Error('sin cierres')));
    await store.loadClosures();

    repo.getPettyFund.mockReturnValueOnce(throwError(() => new Error('sin fondo')));
    await store.loadPettyFund();

    repo.listPettyMovements.mockReturnValueOnce(throwError(() => new Error('sin caja chica')));
    await store.loadPettyMovements();

    repo.listTransfers.mockReturnValueOnce(throwError(() => new Error('sin transferencias')));
    await store.loadTransfers();

    repo.createCashMovement.mockReturnValueOnce(throwError(() => new Error('falló movimiento')));
    expect(
      (
        await store.addCashMovement({
          date: cashToday(),
          type: 'ingreso',
          concept: 'Cobro',
          amount: 10,
          paymentMethod: 'efectivo',
        })
      ).ok,
    ).toBe(false);

    repo.annulCashMovement.mockReturnValueOnce(throwError(() => new Error('falló anular')));
    await store.addCashMovement({
      date: cashToday(),
      type: 'ingreso',
      concept: 'Cobro',
      amount: 10,
      paymentMethod: 'efectivo',
    });
    expect((await store.annulCashMovement(store.cash()[0].id)).ok).toBe(false);

    repo.removeCashMovement.mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    expect((await store.removeCashMovement('cash-1')).ok).toBe(false);

    repo.createPaymentMethod.mockReturnValueOnce(throwError(() => new Error('falló método')));
    expect((await store.addPaymentMethod({ name: 'Cheque', kind: 'cheque' })).ok).toBe(false);

    repo.updatePaymentMethod.mockReturnValueOnce(throwError(() => new Error('falló toggle')));
    expect((await store.togglePaymentMethod('method-1')).ok).toBe(false);

    repo.removePaymentMethod.mockReturnValueOnce(throwError(() => new Error('falló borrar')));
    await store.addPaymentMethod({ name: 'Cheque', kind: 'cheque' });
    expect((await store.removePaymentMethod('method-1')).ok).toBe(false);

    repo.createClosure.mockReturnValueOnce(throwError(() => new Error('falló cierre')));
    expect((await store.addCashClosure({ date: cashToday(), countedBalance: 1 })).ok).toBe(false);

    repo.savePettyFund.mockReturnValueOnce(throwError(() => new Error('falló fondo')));
    expect((await store.updatePettyFund(100, 'Karla')).ok).toBe(false);

    repo.createPettyMovement.mockReturnValueOnce(throwError(() => new Error('falló petty')));
    expect(
      (
        await store.addPettyCashMovement({
          date: cashToday(),
          type: 'gasto',
          concept: 'Café',
          amount: 10,
        })
      ).ok,
    ).toBe(false);

    repo.createTransfer.mockReturnValueOnce(throwError(() => new Error('falló transferencia')));
    expect(
      (
        await store.addCashTransfer({
          date: cashToday(),
          fromId: 'cash',
          fromLabel: 'Caja',
          fromKind: 'cash',
          toId: 'bank-1',
          toLabel: 'BAC',
          toKind: 'bank',
          amount: 50,
          concept: 'Depósito',
        })
      ).ok,
    ).toBe(false);

    repo.annulTransfer.mockReturnValueOnce(
      throwError(() => new Error('falló anular transferencia')),
    );
    transferState = [transfer({ id: 'transfer-x' })];
    await store.loadTransfers();
    expect((await store.annulCashTransfer('transfer-x')).ok).toBe(false);
  });
});
