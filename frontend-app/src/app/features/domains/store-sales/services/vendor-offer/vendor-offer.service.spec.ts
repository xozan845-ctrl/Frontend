import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VendorOfferService } from './vendor-offer.service';
import { environment } from '../../../../../../environments/environment';
import { AuthStore } from '@domains/session/public-api';

describe('VendorOfferService', () => {
  let service: VendorOfferService;
  let httpMock: HttpTestingController;

  const originalApiUrl = environment.apiUrl;

  const build = (storeId: string | null = 't-1') => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: { user: () => ({ storeId }) } },
      ],
    });
    service = TestBed.inject(VendorOfferService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar las ofertas con paginación', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.listOffers(2, 10).subscribe((page) => (result = page));

    const request = httpMock.expectOne('https://api.test/vendedores/me/ofertas?pagina=2&limite=10');
    expect(request.request.method).toBe('GET');
    request.flush({
      items: [
        { id: 'of-1', producto_nombre: 'Teclado', precio_base: '1000.00', precio_venta: '1150.00' },
      ],
      total: 11,
      pagina: 2,
      limite: 10,
      paginas: 2,
    });

    expect(result).toMatchObject({
      total: 11,
      page: 2,
      limit: 10,
      pages: 2,
      items: [{ id: 'of-1', productName: 'Teclado', basePrice: 1000, salePrice: 1150 }],
    });
  });

  it('debe cambiar el precio de reventa de una oferta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.updatePrice('of-1', 1250, 15).subscribe((offer) => (result = offer));

    const request = httpMock.expectOne('https://api.test/vendedores/productos/of-1');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      precio_venta: '1250.00',
      participacion_empresa_porcentaje: 15,
    });
    request.flush({
      id: 'of-1',
      producto_nombre: 'Teclado',
      precio_venta: '1250.00',
      participacion_empresa_porcentaje: 15,
    });

    expect(result).toMatchObject({
      id: 'of-1',
      basePrice: 0,
      salePrice: 1250,
      participacionEmpresaPorcentaje: 15,
    });
  });

  it('debe permitir limpiar la participación empresarial para volver a automático', () => {
    environment.apiUrl = 'https://api.test';
    build();

    service.updatePrice('of-1', 1250, null).subscribe();

    const request = httpMock.expectOne('https://api.test/vendedores/productos/of-1');
    expect(request.request.body).toEqual({
      precio_venta: '1250.00',
      participacion_empresa_porcentaje: null,
    });
    request.flush({ id: 'of-1', precio_venta: '1250.00' });
  });

  it('debe publicar una oferta desde el catálogo', () => {
    environment.apiUrl = 'https://api.test';
    build();

    service.publishOffer({ itemId: 'p-1', salePrice: 1150, currency: 'nio' }).subscribe();
    const request = httpMock.expectOne('https://api.test/vendedores/productos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      item_id: 'p-1',
      tienda_id: 't-1',
      precio_venta: '1150.00',
      moneda: 'NIO',
    });
    request.flush({
      id: 'of-2',
      tienda_id: 't-1',
      producto_id: 'p-1',
      sku: 'SKU-1',
      producto_nombre: 'Café',
      precio_base: 100,
      precio_venta: 115,
      stock: 5,
      estado: 'activa',
    });
  });

  it('no publica productos sin contexto de tienda asignada', () => {
    environment.apiUrl = 'https://api.test';
    build(null);
    let error: Error | undefined;

    service
      .publishOffer({ itemId: 'p-1', salePrice: 1150, currency: 'NIO' })
      .subscribe({ error: (e: Error) => (error = e) });

    expect(error?.message).toContain('No hay una tienda asignada');
    httpMock.expectNone('https://api.test/vendedores/productos');
  });

  it('debe traducir el error al listar ofertas', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let error: Error | undefined;

    service.listOffers(1, 20).subscribe({ error: (e: Error) => (error = e) });
    httpMock
      .expectOne('https://api.test/vendedores/me/ofertas?pagina=1&limite=20')
      .flush({ mensaje: 'Sesión expirada.' }, { status: 401, statusText: 'Unauthorized' });

    expect(error?.message).toBe('Sesión expirada.');
  });

  it('debe traducir el error al cambiar el precio de reventa', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let error: Error | undefined;

    service.updatePrice('of-1', 95).subscribe({ error: (e: Error) => (error = e) });
    httpMock
      .expectOne('https://api.test/vendedores/productos/of-1')
      .flush(
        { mensaje: 'El precio de reventa debe ser al menos el 115 % del precio base.' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(error?.message).toBe('El precio de reventa debe ser al menos el 115 % del precio base.');
  });

  it('debe degradar cuando la oferta actualizada no se puede interpretar', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let error: Error | undefined;

    service.updatePrice('of-1', 115).subscribe({ error: (e: Error) => (error = e) });
    httpMock.expectOne('https://api.test/vendedores/productos/of-1').flush({ sin: 'id' });

    expect(error?.message).toBe('No se pudo interpretar la oferta actualizada.');
  });

  it('debe emitir un error cuando no hay apiUrl configurada', () => {
    environment.apiUrl = '';
    build();
    const errors: Error[] = [];

    service.listOffers(1, 20).subscribe({ error: (e: Error) => errors.push(e) });
    service.updatePrice('of-1', 115).subscribe({ error: (e: Error) => errors.push(e) });
    service
      .publishOffer({ itemId: 'p-1', salePrice: 1150, currency: 'NIO' })
      .subscribe({ error: (e: Error) => errors.push(e) });

    expect(errors).toHaveLength(3);
    expect(errors.every((error) => error.message.includes('apiUrl no configurado'))).toBe(true);
  });
});
