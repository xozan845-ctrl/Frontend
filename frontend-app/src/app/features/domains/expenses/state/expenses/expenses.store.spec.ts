import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore } from '../../../session/public-api';
import { EXPENSES_REPOSITORY } from '../../repositories/expenses.repository';
import type { CreateExpensePayload, ExpenseRecord } from '../../models/expense.model';
import { ExpensesStore } from './expenses.store';

function localDate(daysFromToday = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function payload(overrides: Partial<CreateExpensePayload> = {}): CreateExpensePayload {
  return {
    date: localDate(),
    concept: 'Publicidad',
    category: 'publicidad',
    type: 'inmediato',
    amount: 100,
    paymentMethod: 'efectivo',
    includesVat: false,
    irRetention: 0,
    beneficiary: '',
    notes: '',
    scheduledFor: '',
    recurrence: '',
    ...overrides,
  };
}

function expense(overrides: Partial<ExpenseRecord> = {}): ExpenseRecord {
  return {
    id: 'expense-1',
    date: localDate(),
    concept: 'Publicidad',
    category: 'publicidad',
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
    createdAt: `${localDate()}T12:00:00.000Z`,
    ...overrides,
  };
}

describe('ExpensesStore', () => {
  const tenantId = signal<string | null>('tenant-1');
  const authStore = {
    user: computed(() => ({ id: 'u-1', name: 'Karla López', tenantId: tenantId() })),
  };
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listExpenses: vi.fn(() => of([] as ExpenseRecord[])),
    createExpense: vi.fn((value: CreateExpensePayload) =>
      of(expense({ ...value, status: 'pendiente' as const })),
    ),
    updateExpense: vi.fn((id: string, value: CreateExpensePayload) =>
      of(expense({ ...value, id })),
    ),
    payExpense: vi.fn((id: string) => of(expense({ id, status: 'pagado' as const }))),
    cancelExpense: vi.fn((id: string) => of(expense({ id, status: 'cancelado' as const }))),
    removeExpense: vi.fn(() => of(undefined)),
  };

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        ExpensesStore,
        { provide: AuthStore, useValue: authStore },
        { provide: NotificationService, useValue: notification },
        { provide: EXPENSES_REPOSITORY, useValue: repo },
      ],
    });
    const store = TestBed.inject(ExpensesStore);
    await Promise.resolve();
    await Promise.resolve();
    return store;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    tenantId.set('tenant-1');
    TestBed.resetTestingModule();
  });

  it('debe registrar, actualizar, pagar, cancelar y eliminar gastos', async () => {
    const store = await setup();

    expect((await store.addExpense(payload())).ok).toBe(true);
    expect(store.records()).toHaveLength(1);
    expect(repo.createExpense).toHaveBeenCalledTimes(1);
    expect(repo.payExpense).toHaveBeenCalledTimes(1);
    expect(notification.showSuccess).toHaveBeenCalledWith('Gasto registrado.');
    const id = store.records()[0].id;

    expect(
      (await store.updateExpense(id, payload({ concept: 'Publicidad actualizada', amount: 200 })))
        .ok,
    ).toBe(true);
    expect(store.records()[0]).toMatchObject({ concept: 'Publicidad actualizada', amount: 200 });

    expect((await store.markPaid(id)).ok).toBe(true);
    expect(store.records()[0].status).toBe('pagado');
    expect((await store.cancelExpense(id)).ok).toBe(true);
    expect(store.records()[0].status).toBe('cancelado');
    expect((await store.removeExpense(id)).ok).toBe(true);
    expect(store.records()).toEqual([]);
  });

  it('no paga automáticamente los gastos programados', async () => {
    const store = await setup();
    await store.addExpense(payload({ type: 'programado' }));
    expect(repo.payExpense).not.toHaveBeenCalled();
    expect(store.records()[0].status).toBe('pendiente');
  });

  it('debe cargar los gastos del API', async () => {
    repo.listExpenses.mockReturnValueOnce(of([expense({ id: 'saved' })]));
    const store = await setup();
    expect(store.records().map((record) => record.id)).toEqual(['saved']);
  });

  it('debe exponer KPIs, categorías y saludo', async () => {
    const store = await setup();

    expect(store.summary()).toMatchObject({ day: 0, month: 0, year: 0 });
    expect(store.categories().map((category) => category.value)).toContain('publicidad');
    expect(store.categoryLabels()['publicidad']).toBe('Publicidad');
    expect(store.greeting()).toContain('Karla');
  });

  it('debe filtrar por tab, tipo, estado, categoría y búsqueda', async () => {
    const store = await setup();
    await store.addExpense(payload({ concept: 'Publicidad', category: 'publicidad' }));
    await store.addExpense(payload({ concept: 'Renta', category: 'renta', type: 'programado' }));
    await store.addExpense(
      payload({ concept: 'Salario', category: 'salarios', type: 'recurrente' }),
    );

    store.setTab('scheduled');
    expect(store.filtered()).toHaveLength(2);
    store.setTab('all');
    store.setType('inmediato');
    expect(store.filtered()).toHaveLength(1);
    store.setType('all');
    store.setStatus('pagado');
    expect(store.filtered()).toHaveLength(1);
    store.setStatus('all');
    store.setCategory('renta');
    expect(store.filtered()).toHaveLength(1);
    store.setCategory('all');
    store.setSearch('salario');
    expect(store.filtered()).toHaveLength(1);
  });

  it('debe paginar los gastos filtrados', async () => {
    const store = await setup();
    for (let index = 0; index < 7; index += 1) {
      await store.addExpense(payload({ concept: `Gasto ${index}` }));
    }

    expect(store.pagedRecords()).toHaveLength(5);
    expect(store.pageCount()).toBe(2);
    store.nextPage();
    expect(store.currentPage()).toBe(2);
    expect(store.pagedRecords()).toHaveLength(2);
    store.previousPage();
    expect(store.currentPage()).toBe(1);
  });

  it('debe rechazar gastos inválidos y actualizaciones inexistentes', async () => {
    const store = await setup();
    expect(await store.addExpense(payload({ concept: '', amount: 0 }))).toEqual({
      ok: false,
      message: 'Revisa concepto, categoría, tipo e importe.',
    });
    expect(await store.updateExpense('missing', payload())).toEqual({
      ok: false,
      message: 'El gasto no existe.',
    });
    expect(repo.createExpense).not.toHaveBeenCalled();
  });

  it('debe reportar errores del API y no dejar registros', async () => {
    const store = await setup();

    repo.listExpenses.mockReturnValueOnce(throwError(() => new Error('sin gastos')));
    await store.loadExpenses();
    expect(notification.showError).toHaveBeenCalledWith('sin gastos');

    repo.createExpense.mockReturnValueOnce(throwError(() => new Error('falló crear')));
    expect((await store.addExpense(payload())).ok).toBe(false);

    repo.payExpense.mockReturnValueOnce(throwError(() => new Error('falló pagar')));
    expect((await store.addExpense(payload({ type: 'programado' }))).ok).toBe(true);
    expect((await store.markPaid('expense-1')).ok).toBe(false);

    repo.cancelExpense.mockReturnValueOnce(throwError(() => new Error('falló cancelar')));
    expect((await store.cancelExpense('expense-1')).ok).toBe(false);

    repo.removeExpense.mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    expect((await store.removeExpense('expense-1')).ok).toBe(false);

    repo.updateExpense.mockReturnValueOnce(throwError(() => new Error('falló actualizar')));
    const current = store.records()[0];
    expect((await store.updateExpense(current.id, payload())).ok).toBe(false);
  });
});
