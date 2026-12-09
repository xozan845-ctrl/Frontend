import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FinanceService } from './finance.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const MOVEMENT = {
  id: 'cash-1',
  date: '2026-01-15',
  type: 'ingreso',
  concept: 'Cobro',
  amountCents: 10000,
  paymentMethod: 'efectivo',
  category: 'aporte',
  source: 'manual',
  status: 'completado',
  currency: 'NIO',
  originalAmountCents: 10000,
  exchangeRate: 1,
  reference: '',
  observations: '',
  createdAt: '2026-01-15T12:00:00.000Z',
};
const METHOD = {
  id: 'method-1',
  name: 'Cheque',
  kind: 'cheque',
  icon: 'money-check',
  active: true,
  createdAt: '2026-01-15T12:00:00.000Z',
};
const CLOSURE = {
  id: 'closure-1',
  date: '2026-01-15',
  openingBalanceCents: 0,
  incomeCents: 10000,
  expenseCents: 0,
  expectedBalanceCents: 10000,
  countedBalanceCents: 10000,
  differenceCents: 0,
  movementsCount: 1,
  notes: '',
  closedAt: '2026-01-15T20:00:00.000Z',
};
const PETTY_FUND = {
  amountCents: 100000,
  responsible: 'Karla',
  updatedAt: '2026-01-15T12:00:00.000Z',
};
const PETTY = {
  id: 'petty-1',
  date: '2026-01-15',
  type: 'gasto',
  concept: 'Café',
  amountCents: 1000,
  createdAt: '2026-01-15T12:00:00.000Z',
};
const TRANSFER = {
  id: 'transfer-1',
  date: '2026-01-15',
  fromId: 'cash',
  fromLabel: 'Caja',
  fromKind: 'cash',
  toId: 'bank-1',
  toLabel: 'BAC',
  toKind: 'bank',
  amountCents: 25000,
  concept: 'Depósito',
  notes: '',
  status: 'completado',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('FinanceService', () => {
  let service: FinanceService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FinanceService);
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

  it('debe listar, crear, anular y eliminar movimientos', () => {
    build();

    service.listCashMovements().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/movimientos`).flush([MOVEMENT]);

    service
      .createCashMovement({
        date: '2026-01-15',
        type: 'ingreso',
        concept: 'Cobro',
        amount: 100,
        paymentMethod: 'efectivo',
      })
      .subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/caja/movimientos`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ amountCents: 10000 });
    create.flush(MOVEMENT);

    service.annulCashMovement('cash-1').subscribe();
    const annul = httpMock.expectOne(`${BASE}/comercio/caja/movimientos/cash-1/anular`);
    expect(annul.request.method).toBe('POST');
    annul.flush({ ...MOVEMENT, status: 'anulado' });

    service.removeCashMovement('cash-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/caja/movimientos/cash-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe administrar métodos de pago', () => {
    build();

    service.listPaymentMethods().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago`).flush([METHOD]);

    service.createPaymentMethod({ name: 'Cheque', kind: 'cheque' }).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago`);
    expect(create.request.method).toBe('POST');
    create.flush(METHOD);

    service.updatePaymentMethod('method-1', { active: false }).subscribe();
    const update = httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago/method-1`);
    expect(update.request.method).toBe('PATCH');
    update.flush({ ...METHOD, active: false });

    service.removePaymentMethod('method-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago/method-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe listar y crear cierres', () => {
    build();

    service.listClosures().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/cierres`).flush([CLOSURE]);

    service.createClosure({ date: '2026-01-15', countedBalance: 100 }).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/caja/cierres`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ countedBalanceCents: 10000 });
    create.flush(CLOSURE);
  });

  it('debe cargar y guardar el fondo y los movimientos de caja chica', () => {
    build();

    service.getPettyFund().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/chica/fondo`).flush(PETTY_FUND);

    service.savePettyFund(1000, 'Karla').subscribe();
    const save = httpMock.expectOne(`${BASE}/comercio/caja/chica/fondo`);
    expect(save.request.method).toBe('PUT');
    save.flush(PETTY_FUND);

    service.listPettyMovements().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/chica/movimientos`).flush([PETTY]);

    service
      .createPettyMovement({
        date: '2026-01-15',
        type: 'gasto',
        concept: 'Café',
        amount: 10,
      })
      .subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/caja/chica/movimientos`);
    expect(create.request.method).toBe('POST');
    create.flush(PETTY);
  });

  it('debe listar, crear y anular transferencias', () => {
    build();

    service.listTransfers().subscribe();
    httpMock.expectOne(`${BASE}/comercio/caja/transferencias`).flush([TRANSFER]);

    service
      .createTransfer({
        date: '2026-01-15',
        fromId: 'cash',
        fromLabel: 'Caja',
        fromKind: 'cash',
        toId: 'bank-1',
        toLabel: 'BAC',
        toKind: 'bank',
        amount: 250,
        concept: 'Depósito',
      })
      .subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/caja/transferencias`);
    expect(create.request.method).toBe('POST');
    create.flush(TRANSFER);

    service.annulTransfer('transfer-1').subscribe();
    const annul = httpMock.expectOne(`${BASE}/comercio/caja/transferencias/transfer-1/anular`);
    expect(annul.request.method).toBe('POST');
    annul.flush({ ...TRANSFER, status: 'anulado' });
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listCashMovements().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/movimientos`).flush('boom', boom);

    service
      .createCashMovement({
        date: '2026-01-15',
        type: 'ingreso',
        concept: 'Cobro',
        amount: 100,
        paymentMethod: 'efectivo',
      })
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/movimientos`).flush({ id: 'sin monto' });

    service.listPaymentMethods().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago`).flush('boom', boom);

    service.createPaymentMethod({ name: 'Cheque', kind: 'cheque' }).subscribe({
      error: (err: Error) => errors.push(err.message),
    });
    httpMock.expectOne(`${BASE}/comercio/caja/metodos-pago`).flush({ id: 'sin nombre' });

    service.listClosures().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/cierres`).flush('boom', boom);

    service.createClosure({ date: '2026-01-15', countedBalance: 100 }).subscribe({
      error: (err: Error) => errors.push(err.message),
    });
    httpMock.expectOne(`${BASE}/comercio/caja/cierres`).flush({ id: 'sin fecha' });

    service.getPettyFund().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/chica/fondo`).flush('boom', boom);

    service.listTransfers().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/transferencias`).flush('boom', boom);

    service
      .createTransfer({
        date: '2026-01-15',
        fromId: 'cash',
        fromLabel: 'Caja',
        fromKind: 'cash',
        toId: 'bank-1',
        toLabel: 'BAC',
        toKind: 'bank',
        amount: 250,
        concept: 'Depósito',
      })
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/caja/transferencias`).flush({ id: 'sin monto' });

    expect(errors).toEqual([
      'No se pudieron cargar los movimientos de caja.',
      'No se pudo interpretar el movimiento de caja.',
      'No se pudieron cargar los métodos de pago.',
      'No se pudo interpretar el método de pago.',
      'No se pudieron cargar los cierres de caja.',
      'No se pudo interpretar el cierre de caja.',
      'No se pudo cargar el fondo de caja chica.',
      'No se pudieron cargar las transferencias.',
      'No se pudo interpretar la transferencia.',
    ]);
  });
});
