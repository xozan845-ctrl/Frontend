import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BanksService } from './banks.service';
import { environment } from '../../../../../../environments/environment';
import type { CreateBankAccountPayload } from '../../models/bank.model';

const BASE = 'https://api.test';
const PAYLOAD: CreateBankAccountPayload = {
  bank: 'Banco',
  alias: 'Caja',
  accountNumber: '1',
  type: 'ahorro',
  balance: 100,
};
const BACKEND = {
  id: 'bank-1',
  bank: 'Banco',
  alias: 'Caja',
  accountNumber: '1',
  type: 'ahorro',
  balanceCents: 10000,
};

describe('BanksService', () => {
  let service: BanksService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BanksService);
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

  it('debe listar, crear, actualizar y eliminar cuentas', () => {
    build();

    service.listAccounts().subscribe();
    httpMock.expectOne(`${BASE}/comercio/bancos-cuentas`).flush([BACKEND]);

    service.createAccount(PAYLOAD).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/bancos-cuentas`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ balanceCents: 10000 });
    create.flush(BACKEND);

    service.updateAccount('bank-1', PAYLOAD).subscribe();
    const update = httpMock.expectOne(`${BASE}/comercio/bancos-cuentas/bank-1`);
    expect(update.request.method).toBe('PATCH');
    update.flush(BACKEND);

    service.removeAccount('bank-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/bancos-cuentas/bank-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listAccounts().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/bancos-cuentas`).flush('boom', boom);

    service.createAccount(PAYLOAD).subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/bancos-cuentas`).flush({ id: 'sin banco' });

    service.updateAccount('bank-1', PAYLOAD).subscribe({
      error: (err: Error) => errors.push(err.message),
    });
    httpMock.expectOne(`${BASE}/comercio/bancos-cuentas/bank-1`).flush('boom', boom);

    service.removeAccount('bank-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/bancos-cuentas/bank-1`).flush('boom', boom);

    expect(errors).toEqual([
      'No se pudieron cargar las cuentas bancarias.',
      'No se pudo interpretar la cuenta bancaria.',
      'No se pudo actualizar la cuenta bancaria.',
      'No se pudo eliminar la cuenta bancaria.',
    ]);
  });
});
