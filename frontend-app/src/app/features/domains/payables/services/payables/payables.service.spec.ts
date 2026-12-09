import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PayablesService } from './payables.service';
import { environment } from '../../../../../../environments/environment';
import type { CreatePayablePayload } from '../../models/payables.model';

const BASE = 'https://api.test';
const PAYLOAD: CreatePayablePayload = {
  supplier: 'Proveedor',
  concept: 'Factura',
  dueDate: '2026-02-01',
  amount: 250,
};
const BACKEND = {
  id: 'payable-1',
  supplier: 'Proveedor',
  concept: 'Factura',
  dueDate: '2026-02-01',
  amountCents: 25000,
  status: 'pendiente',
  paidAt: '',
};

describe('PayablesService', () => {
  let service: PayablesService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PayablesService);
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

  it('debe listar, crear, pagar y eliminar cuentas por pagar', () => {
    build();

    service.listPayables().subscribe();
    httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar`).flush([BACKEND]);

    service.createPayable(PAYLOAD).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ amountCents: 25000 });
    create.flush(BACKEND);

    service.payPayable('payable-1').subscribe();
    const pay = httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar/payable-1/pagar`);
    expect(pay.request.method).toBe('POST');
    pay.flush({ ...BACKEND, status: 'pagada', paidAt: '2026-02-01' });

    service.removePayable('payable-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar/payable-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listPayables().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar`).flush('boom', boom);

    service.createPayable(PAYLOAD).subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar`).flush({ id: 'sin monto' });

    service.payPayable('payable-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar/payable-1/pagar`).flush({ id: 'x' });

    service
      .removePayable('payable-1')
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/cuentas-por-pagar/payable-1`).flush('boom', boom);

    expect(errors).toEqual([
      'No se pudieron cargar las cuentas por pagar.',
      'No se pudo interpretar la cuenta por pagar.',
      'No se pudo interpretar la cuenta por pagar.',
      'No se pudo eliminar la cuenta por pagar.',
    ]);
  });
});
