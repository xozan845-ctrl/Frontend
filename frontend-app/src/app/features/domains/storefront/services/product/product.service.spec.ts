import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { Storefront } from '../../repositories/product.repository';
import { environment } from '../../../../../../environments/environment';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    httpMock?.verify();
    environment.apiUrl = originalApiUrl;
  });

  it('debe desenvolver el storefront con envelope data y adaptar tienda + ofertas', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: Storefront | undefined;

    service.getStorefront('tienda-1').subscribe((storefront) => (result = storefront));

    const storefrontRequest = httpMock.expectOne('https://api.test/tiendas/tienda-1');
    expect(storefrontRequest.request.method).toBe('GET');

    storefrontRequest.flush({
      data: {
        tienda: { id: 'tienda-1', nombre: 'Mi Tienda', descripcion: 'Demo' },
        ofertas: [
          {
            id: 'of-1',
            item_type: 'producto',
            item_id: 'p-1',
            producto_nombre: 'Teclado',
            precio_venta: '1380.00',
            stock: 10,
            sku: 'SKU-TEC',
            atributos: { descripcion: 'Teclado mecánico', categoria: 'Electronics' },
            imagen_url: '/api/v2/storage/public/objetos/teclado.png',
          },
        ],
      },
      meta: { statusCode: 200 },
    });

    expect(result?.store).toMatchObject({ id: 'tienda-1', name: 'Mi Tienda' });
    expect(result?.products[0]).toMatchObject({
      id: 'of-1',
      itemId: 'p-1',
      name: 'Teclado',
      price: 1380,
      stock: 10,
      category: 'Electronics',
      description: 'Teclado mecánico',
      imageUrl: '/api/v2/storage/public/objetos/teclado.png',
    });
  });

  it('debe usar SKU y General cuando la oferta no trae atributos públicos', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: Storefront | undefined;

    service.getStorefront('tienda-1').subscribe((storefront) => (result = storefront));

    httpMock.expectOne('https://api.test/tiendas/tienda-1').flush({
      data: {
        tienda: { id: 'tienda-1', nombre: 'Mi Tienda' },
        ofertas: [
          {
            id: 'of-1',
            item_id: 'p-1',
            producto_nombre: 'Teclado',
            precio_venta: '1380.00',
            stock: 10,
            sku: 'SKU-TEC',
            atributos: {},
          },
        ],
      },
      meta: { statusCode: 200 },
    });

    expect(result?.products[0]).toMatchObject({
      itemId: 'p-1',
      description: 'SKU SKU-TEC',
      category: 'General',
    });
  });

  it('no debe consultar el catálogo maestro para el comprador', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: Storefront | undefined;

    service.getStorefront('tienda-1').subscribe((storefront) => (result = storefront));

    httpMock.expectOne('https://api.test/tiendas/tienda-1').flush({
      data: {
        tienda: { id: 'tienda-1' },
        ofertas: [{ id: 'of-1', producto_nombre: 'Teclado', precio_venta: '100.00', stock: 1 }],
      },
      meta: { statusCode: 200 },
    });

    httpMock.expectNone((request) => request.url.includes('/catalog/items'));
    expect(result?.products[0]).toMatchObject({ name: 'Teclado', category: 'General' });
  });

  it('debe traducir el error del storefront a un mensaje de dominio', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let error: Error | undefined;

    service.getStorefront('tienda-1').subscribe({ error: (err: Error) => (error = err) });

    const storefront = httpMock.expectOne('https://api.test/tiendas/tienda-1');
    storefront.flush(
      { codigo: 'NO_ENCONTRADO', mensaje: 'Tienda no encontrada' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(error?.message).toBe('Tienda no encontrada');
  });

  it('debe emitir un error cuando no hay apiUrl configurada', () => {
    environment.apiUrl = '';
    build();
    let error: Error | undefined;

    service.getStorefront('tienda-1').subscribe({ error: (err: Error) => (error = err) });

    expect(error?.message).toContain('apiUrl no configurado');
  });
});
