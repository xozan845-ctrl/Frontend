import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyPortalService } from './company-portal.service';
import { environment } from '../../../../../../environments/environment';
import type { CompanySalePaymentMethod } from '../../models/company-sale.model';
import {
  COMPANY_SALES_FIXTURE,
  COMPANY_STORES_FIXTURE,
} from '../../adapters/fixtures/company-portal.fixture';

describe('CompanyPortalService', () => {
  let service: CompanyPortalService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyPortalService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar órdenes con filtros de tienda, estado y límite', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.orders({ storeId: 'tienda-1', status: 'pagada', limit: 10 }).subscribe((orders) => {
      result = orders;
    });

    const request = httpMock.expectOne((req) => req.url === 'https://api.test/orders/empresa');
    expect(request.request.params.get('tiendaId')).toBe('tienda-1');
    expect(request.request.params.get('estado')).toBe('pagada');
    expect(request.request.params.get('limite')).toBe('10');
    request.flush([
      {
        id: 'o-1',
        estado: 'pagada',
        total_cents: 230000,
        tienda_id: 'tienda-1',
        creado_en: '2026-10-22T15:00:00.000Z',
      },
    ]);

    expect(result).toHaveLength(1);
  });

  it('debe cargar ventas y tiendas de la empresa', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let sales: unknown;
    let stores: unknown;

    service.sales().subscribe((value) => (sales = value));
    service.stores().subscribe((value) => (stores = value));

    httpMock
      .expectOne('https://api.test/empresarios/me/ventas')
      .flush({ data: COMPANY_SALES_FIXTURE, meta: { statusCode: 200 } });
    httpMock.expectOne('https://api.test/empresarios/me/tiendas').flush(COMPANY_STORES_FIXTURE);

    expect(sales).toMatchObject({ companyId: 'empresa-1' });
    expect(stores).toHaveLength(2);
  });

  it('debe crear una tienda para el negocio activo', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .createStore({ name: 'Centro', description: 'Principal' })
      .subscribe((store) => (result = store));

    const request = httpMock.expectOne('https://api.test/vendedores/tienda');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nombre: 'Centro', descripcion: 'Principal' });
    request.flush({
      data: {
        id: 'tienda-3',
        empresa_id: 'empresa-1',
        nombre: 'Centro',
        descripcion: 'Principal',
      },
      meta: { statusCode: 201 },
    });

    expect(result).toMatchObject({ id: 'tienda-3', name: 'Centro' });
  });

  it('debe aceptar la tienda creada sin envelope', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.createStore({ name: 'Centro' }).subscribe((store) => (result = store));
    httpMock.expectOne('https://api.test/vendedores/tienda').flush({
      id: 'tienda-3',
      nombre: 'Centro',
    });

    expect(result).toMatchObject({ id: 'tienda-3', name: 'Centro' });
  });

  it('debe traducir el error al crear una tienda', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service.createStore({ name: 'Centro' }).subscribe({
      error: (error: Error) => errors.push(error),
    });
    httpMock
      .expectOne('https://api.test/vendedores/tienda')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(errors[0].message).toBe('No se pudo crear la tienda.');
  });

  it('debe registrar una venta de empresa con items del catálogo', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .createSale({
        items: [{ itemId: '11111111-1111-1111-1111-111111111111', quantity: 2 }],
        clientPartId: null,
        paymentMethod: 'efectivo',
        discountPercent: 10,
        notes: '  Entregar mañana  ',
        date: '2026-10-22',
      })
      .subscribe((order) => (result = order));

    const request = httpMock.expectOne('https://api.test/orders/empresa');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      cliente_parte_id: null,
      metodo_pago: 'efectivo',
      descuento_porcentaje: 10,
      notas: 'Entregar mañana',
      fecha: '2026-10-22',
      items: [{ item_id: '11111111-1111-1111-1111-111111111111', cantidad: 2 }],
    });
    request.flush({
      data: {
        id: 'o-created',
        estado: 'pagada',
        total_cents: 230000,
        creado_en: '2026-10-22T15:00:00.000Z',
      },
    });

    expect(result).toMatchObject({ id: 'o-created', total: 2300 });
  });

  it('debe enviar los métodos de pago del POS con su código de backend', () => {
    environment.apiUrl = 'https://api.test';
    build();

    const cases: readonly [CompanySalePaymentMethod, string | null, string][] = [
      ['separado', null, 'separado'],
      ['separado', '22222222-2222-2222-2222-222222222222', 'separado'],
      ['paypal', null, 'paypal'],
      ['tarjeta', null, 'tarjeta_presencial'],
      ['otro', null, 'otro'],
    ];
    for (const [method, clientPartId, expected] of cases) {
      service
        .createSale({
          items: [{ itemId: '11111111-1111-1111-1111-111111111111', quantity: 1 }],
          clientPartId,
          paymentMethod: method,
          discountPercent: 0,
          notes: '',
          date: '2026-10-22',
        })
        .subscribe();
      const request = httpMock.expectOne('https://api.test/orders/empresa');
      expect(request.request.body.metodo_pago).toBe(expected);
      request.flush({
        data: {
          id: `o-${expected}`,
          estado: 'creada',
          total_cents: 100,
          creado_en: '2026-10-22T15:00:00.000Z',
        },
      });
    }
  });

  it('debe rechazar una respuesta de venta inválida y traducir errores', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service
      .createSale({
        items: [{ itemId: 'p-1', quantity: 1 }],
        clientPartId: null,
        paymentMethod: 'efectivo',
        discountPercent: 0,
        notes: '',
        date: '2026-10-22',
      })
      .subscribe({ error: (error: Error) => errors.push(error) });
    httpMock.expectOne('https://api.test/orders/empresa').flush({ data: { sin: 'id' } });
    expect(errors[0].message).toBe('No se pudo interpretar la venta.');

    service
      .createSale({
        items: [{ itemId: 'p-1', quantity: 1 }],
        clientPartId: null,
        paymentMethod: 'efectivo',
        discountPercent: 0,
        notes: '',
        date: '2026-10-22',
      })
      .subscribe({ error: (error: Error) => errors.push(error) });
    httpMock
      .expectOne('https://api.test/orders/empresa')
      .flush({}, { status: 500, statusText: 'Server Error' });
    expect(errors[1].message).toBe('No se pudo registrar la venta.');

    environment.apiUrl = '';
    service
      .createSale({
        items: [{ itemId: 'p-1', quantity: 1 }],
        clientPartId: null,
        paymentMethod: 'efectivo',
        discountPercent: 0,
        notes: '',
        date: '2026-10-22',
      })
      .subscribe({ error: (error: Error) => errors.push(error) });
    expect(errors[2].message).toContain('apiUrl no configurado');
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service.orders().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne((req) => req.url === 'https://api.test/orders/empresa')
      .flush({ mensaje: 'Sin empresa.' }, { status: 400, statusText: 'Bad Request' });

    service.sales().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/empresarios/me/ventas')
      .flush({}, { status: 500, statusText: 'Server Error' });

    service.stores().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/empresarios/me/tiendas')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(errors[0].message).toBe('Sin empresa.');
    expect(errors[1].message).toBe('No se pudo cargar el estado de cuenta.');
    expect(errors[2].message).toBe('No se pudieron cargar las tiendas.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.orders().subscribe({ error: (e: Error) => missing.push(e) });
    service.stores().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing).toHaveLength(2);
    missing.forEach((error) => expect(error.message).toContain('apiUrl no configurado'));
  });
});
