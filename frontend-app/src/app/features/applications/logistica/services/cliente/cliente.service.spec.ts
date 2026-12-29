import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClienteService } from './cliente.service';
import { environment } from '../../../../../../environments/environment';
import { CLIENTES_FIXTURE } from '../../adapters/fixtures/cliente.fixture';

describe('ClienteService', () => {
  let service: ClienteService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClienteService);
    httpMock = TestBed.inject(HttpTestingController);
  };
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar clientes', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;
    service.list().subscribe((clientes) => (result = clientes));
    httpMock
      .expectOne('https://api.test/field/clientes')
      .flush({ data: CLIENTES_FIXTURE, meta: {} });
    expect(result).toHaveLength(2);
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];
    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/clientes')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors[0].message).toBe('Sin acceso.');
    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });
});
