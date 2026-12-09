import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { PAYABLES_REPOSITORY } from '../../repositories/payables.repository';
import { PayablesStore } from './payables.store';
import type { PayableRecord } from '../../models/payables.model';

function localDate(daysFromToday = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function payable(overrides: Partial<PayableRecord> = {}): PayableRecord {
  return {
    id: 'payable-1',
    supplier: 'Proveedor',
    concept: 'Factura',
    dueDate: localDate(5),
    amount: 100,
    status: 'pendiente',
    paidAt: '',
    ...overrides,
  };
}

describe('PayablesStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listPayables: vi.fn(() => of([] as PayableRecord[])),
    createPayable: vi.fn((payload: Partial<PayableRecord>) =>
      of(payable({ ...payload, status: 'pendiente' as const })),
    ),
    payPayable: vi.fn((id: string) =>
      of(payable({ id, status: 'pagada' as const, paidAt: localDate() })),
    ),
    removePayable: vi.fn(() => of(undefined)),
  };

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        PayablesStore,
        { provide: NotificationService, useValue: notification },
        { provide: PAYABLES_REPOSITORY, useValue: repo },
      ],
    });
    const store = TestBed.inject(PayablesStore);
    await Promise.resolve();
    await Promise.resolve();
    return store;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar las cuentas por pagar del API', async () => {
    repo.listPayables.mockReturnValueOnce(of([payable({ id: 'saved' })]));
    const store = await setup();

    expect(store.records().map((record) => record.id)).toEqual(['saved']);
    expect(store.hasRecords()).toBe(true);
  });

  it('debe registrar, pagar y eliminar cuentas con sus avisos', async () => {
    const store = await setup();

    expect(
      (
        await store.addPayable({
          supplier: '  Proveedor  ',
          concept: '  Factura  ',
          dueDate: localDate(5),
          amount: 250,
        })
      ).ok,
    ).toBe(true);
    expect(store.records()).toHaveLength(1);
    expect(store.summary()).toMatchObject({ pendingTotal: 250, pendingCount: 1 });
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta por pagar registrada.');

    const id = store.records()[0].id;
    expect((await store.markPaid(id)).ok).toBe(true);
    expect(store.rows()[0]).toMatchObject({ status: 'pagada' });
    expect(store.rows()[0].paidAt).not.toBe('');
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta marcada como pagada.');

    expect((await store.removePayable(id)).ok).toBe(true);
    expect(store.records()).toEqual([]);
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta por pagar eliminada.');
  });

  it('debe marcar como vencidas las cuentas pendientes con fecha pasada', async () => {
    repo.listPayables.mockReturnValueOnce(
      of([
        payable({ id: 'overdue', dueDate: localDate(-1) }),
        payable({ id: 'today', dueDate: localDate(0) }),
      ]),
    );
    const store = await setup();

    expect(store.rows().find((row) => row.id === 'overdue')?.overdue).toBe(true);
    expect(store.rows().find((row) => row.id === 'today')?.overdue).toBe(false);
    expect(store.summary()).toMatchObject({ overdueTotal: 100 });
  });

  it('debe rechazar payloads inválidos', async () => {
    const store = await setup();

    expect(await store.addPayable({ supplier: '', concept: '', dueDate: '', amount: 0 })).toEqual({
      ok: false,
      message: 'Revisa proveedor, concepto, vencimiento e importe.',
    });
    expect(notification.showSuccess).not.toHaveBeenCalled();
    expect(repo.createPayable).not.toHaveBeenCalled();
  });

  it('debe reportar errores del API', async () => {
    const store = await setup();

    repo.listPayables.mockReturnValueOnce(throwError(() => new Error('sin cuentas')));
    await store.loadPayables();
    expect(notification.showError).toHaveBeenCalledWith('sin cuentas');

    repo.createPayable.mockReturnValueOnce(throwError(() => new Error('falló crear')));
    expect(
      (
        await store.addPayable({
          supplier: 'Proveedor',
          concept: 'Factura',
          dueDate: localDate(1),
          amount: 1,
        })
      ).ok,
    ).toBe(false);

    repo.payPayable.mockReturnValueOnce(throwError(() => new Error('falló pagar')));
    expect((await store.markPaid('payable-1')).ok).toBe(false);

    repo.removePayable.mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    expect((await store.removePayable('payable-1')).ok).toBe(false);
  });
});
