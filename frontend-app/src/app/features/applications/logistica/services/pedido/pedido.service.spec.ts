import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PedidoService } from './pedido.service';
import { environment } from '../../../../../../environments/environment';
import { PEDIDOS_FIXTURE } from '../../adapters/fixtures/pedido.fixture';

describe('PedidoService', () => {
  let service: PedidoService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const envelope = (data: unknown) => ({
    data,
    meta: {
      timestamp: '2026-12-29T12:00:00.000Z',
      path: '/api/v2/field/pedidos',
      method: 'GET',
      statusCode: 200,
    },
  });

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PedidoService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar pedidos', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;
    service.list().subscribe((pedidos) => (result = pedidos));
    httpMock.expectOne('https://api.test/field/pedidos').flush(envelope(PEDIDOS_FIXTURE));
    expect(result).toHaveLength(2);
  });

  it('debe cambiar el estado de un pedido', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;
    service.changeStatus('pedido-1', 'entregado', 'Recibido').subscribe((p) => (result = p));
    const request = httpMock.expectOne('https://api.test/field/pedidos/pedido-1/estado');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ estado: 'entregado', motivo: 'Recibido' });
    request.flush(envelope({ ...PEDIDOS_FIXTURE[0], estado: 'entregado' }));
    expect(result).toMatchObject({ id: 'pedido-1', status: 'entregado' });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];
    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/pedidos')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors[0].message).toBe('Sin acceso.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });
});
