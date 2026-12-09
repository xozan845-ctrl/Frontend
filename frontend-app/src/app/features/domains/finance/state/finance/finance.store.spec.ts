import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { FINANCE_REPOSITORY } from '../../repositories/finance.repository';
import type { CashMovement } from '../../models/finance.model';
import { FinanceStore } from './finance.store';

function movement(overrides: Partial<CashMovement> = {}): CashMovement {
  return {
    id: 'cash-1',
    date: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    type: 'ingreso',
    concept: 'Pago',
    amount: 200,
    currency: 'NIO',
    originalAmount: 200,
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

describe('FinanceStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listCashMovements: vi.fn(() => of([] as CashMovement[])),
    createCashMovement: vi.fn((payload: Partial<CashMovement>) =>
      of(movement({ ...payload, id: 'created' })),
    ),
    annulCashMovement: vi.fn(),
    removeCashMovement: vi.fn(() => of(undefined)),
    listPaymentMethods: vi.fn(() => of([])),
    createPaymentMethod: vi.fn(),
    updatePaymentMethod: vi.fn(),
    removePaymentMethod: vi.fn(() => of(undefined)),
    listClosures: vi.fn(() => of([])),
    createClosure: vi.fn(),
    getPettyFund: vi.fn(() => of({ amount: 0, responsible: '', updatedAt: '' })),
    savePettyFund: vi.fn(),
    listPettyMovements: vi.fn(() => of([])),
    createPettyMovement: vi.fn(),
    listTransfers: vi.fn(() => of([])),
    createTransfer: vi.fn(),
    annulTransfer: vi.fn(),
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
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar los movimientos del API y exponer derivados', async () => {
    repo.listCashMovements.mockReturnValueOnce(of([movement()]));
    const store = await setup();

    expect(store.cash()).toHaveLength(1);
    expect(store.hasCash()).toBe(true);
    expect(store.cashBalance()).toBe(200);
    expect(store.cashKpis().available).toBe(200);
    expect(store.isFirstPage()).toBe(true);
    expect(store.isLastPage()).toBe(true);
  });

  it('debe registrar movimientos y actualizar el libro', async () => {
    const store = await setup();
    const result = await store.addCashMovement({
      date: new Date().toISOString().slice(0, 10),
      type: 'ingreso',
      concept: 'Cobro',
      amount: 150,
      paymentMethod: 'efectivo',
    });

    expect(result.ok).toBe(true);
    expect(store.cash()).toHaveLength(1);
    expect(store.cashBalance()).toBe(150);
    expect(notification.showSuccess).toHaveBeenCalledWith('Movimiento de caja registrado.');
  });

  it('debe rechazar movimientos inválidos sin llamar al API', async () => {
    const store = await setup();
    expect(
      await store.addCashMovement({
        date: '',
        type: 'ingreso',
        concept: '',
        amount: 0,
        paymentMethod: 'efectivo',
      }),
    ).toEqual({ ok: false, message: 'Revisa fecha, concepto e importe del movimiento.' });
    expect(repo.createCashMovement).not.toHaveBeenCalled();
  });

  it('debe reiniciar el estado al invalidar el contexto', async () => {
    const store = await setup();
    await store.addCashMovement({
      date: new Date().toISOString().slice(0, 10),
      type: 'ingreso',
      concept: 'Cobro',
      amount: 150,
      paymentMethod: 'efectivo',
    });
    expect(store.cash()).toHaveLength(1);

    TestBed.inject(ContextIsolationService).invalidate();

    expect(store.cash()).toEqual([]);
    expect(store.cashBalance()).toBe(0);
  });

  it('debe reiniciar solo los filtros con reset', async () => {
    const store = await setup();
    store.setCashPeriod('año');
    store.setCashSearch('algo');
    store.setCashPage(3);

    store.reset();

    expect(store.filters()).toEqual({ period: 'mes', search: '', page: 1 });
  });
});
