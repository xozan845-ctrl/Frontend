import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ExpensesService } from './expenses.service';
import { environment } from '../../../../../../environments/environment';
import type { CreateExpensePayload } from '../../models/expense.model';

const BASE = 'https://api.test';
const PAYLOAD: CreateExpensePayload = {
  date: '2026-01-15',
  concept: 'Publicidad',
  category: 'publicidad',
  type: 'programado',
  amount: 100,
  paymentMethod: 'efectivo',
  includesVat: false,
  irRetention: 0,
  beneficiary: '',
  notes: '',
  scheduledFor: '',
  recurrence: '',
};
const BACKEND = {
  id: 'expense-1',
  date: '2026-01-15',
  concept: 'Publicidad',
  category: 'publicidad',
  type: 'programado',
  amountCents: 10000,
  paymentMethod: 'efectivo',
  status: 'pendiente',
  includesVat: false,
  irRetentionCents: 0,
  beneficiary: '',
  notes: '',
  scheduledFor: '',
  recurrence: '',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('ExpensesService', () => {
  let service: ExpensesService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ExpensesService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    environment.apiUrl = 'https://api.test';
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe listar, crear, actualizar, pagar, cancelar y eliminar gastos', () => {
    build();

    service.listExpenses().subscribe();
    httpMock.expectOne(`${BASE}/comercio/gastos`).flush([BACKEND]);

    service.createExpense(PAYLOAD).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/gastos`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ amountCents: 10000 });
    create.flush(BACKEND);

    service.updateExpense('expense-1', PAYLOAD).subscribe();
    const update = httpMock.expectOne(`${BASE}/comercio/gastos/expense-1`);
    expect(update.request.method).toBe('PATCH');
    update.flush(BACKEND);

    service.payExpense('expense-1').subscribe();
    const pay = httpMock.expectOne(`${BASE}/comercio/gastos/expense-1/pagar`);
    expect(pay.request.method).toBe('POST');
    pay.flush({ ...BACKEND, status: 'pagado' });

    service.cancelExpense('expense-1').subscribe();
    const cancel = httpMock.expectOne(`${BASE}/comercio/gastos/expense-1/cancelar`);
    expect(cancel.request.method).toBe('POST');
    cancel.flush({ ...BACKEND, status: 'cancelado' });

    service.removeExpense('expense-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/gastos/expense-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listExpenses().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/gastos`).flush('boom', boom);

    service.createExpense(PAYLOAD).subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/gastos`).flush({ id: 'sin montos' });

    service.updateExpense('expense-1', PAYLOAD).subscribe({
      error: (err: Error) => errors.push(err.message),
    });
    httpMock.expectOne(`${BASE}/comercio/gastos/expense-1`).flush('boom', boom);

    service.payExpense('expense-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/gastos/expense-1/pagar`).flush({ id: 'x' });

    service.cancelExpense('expense-1').subscribe({
      error: (err: Error) => errors.push(err.message),
    });
    httpMock.expectOne(`${BASE}/comercio/gastos/expense-1/cancelar`).flush({ id: 'x' });

    service
      .removeExpense('expense-1')
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/gastos/expense-1`).flush('boom', boom);

    expect(errors).toEqual([
      'No se pudieron cargar los gastos.',
      'No se pudo interpretar el gasto.',
      'No se pudo actualizar el gasto.',
      'No se pudo interpretar el gasto.',
      'No se pudo interpretar el gasto.',
      'No se pudo eliminar el gasto.',
    ]);
  });
});
