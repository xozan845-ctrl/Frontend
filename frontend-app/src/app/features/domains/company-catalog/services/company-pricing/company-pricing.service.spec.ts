import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyPricingService } from './company-pricing.service';
import { environment } from '../../../../../../environments/environment';

describe('CompanyPricingService', () => {
  let service: CompanyPricingService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyPricingService);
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

  it('debe listar, crear y actualizar listas', () => {
    build();

    service.listPriceLists().subscribe();
    httpMock
      .expectOne('https://api.test/catalog/listas-precio')
      .flush({ data: [{ id: 'l-1', codigo: 'mayorista', nombre: 'Mayorista' }] });

    service
      .createPriceList({
        code: 'mayorista',
        name: 'Mayorista',
        description: '',
        currency: 'NIO',
        segmentCode: '',
        isDefault: false,
        active: true,
      })
      .subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/listas-precio');
    expect(create.request.method).toBe('POST');
    create.flush({ data: { id: 'l-2', codigo: 'mayorista', nombre: 'Mayorista' } });

    service
      .updatePriceList('l-2', {
        code: 'mayorista',
        name: 'Mayorista',
        description: '',
        currency: 'NIO',
        segmentCode: '',
        isDefault: false,
        active: false,
      })
      .subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/listas-precio/l-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ data: { id: 'l-2', codigo: 'mayorista', nombre: 'Mayorista' } });
  });

  it('debe listar, crear, actualizar y eliminar precios', () => {
    build();

    service.listPrices('l-1').subscribe();
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios')
      .flush({ data: [{ id: 'pr-1', item_id: 'item-1', precio_cents: 150000 }] });

    service
      .createPrice('l-1', { itemId: 'item-1', fromQuantity: 1, toQuantity: null, price: '1500' })
      .subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/listas-precio/l-1/precios');
    expect(create.request.method).toBe('POST');
    create.flush({ data: { id: 'pr-2', item_id: 'item-1', precio_cents: 150000 } });

    service
      .updatePrice('l-1', 'pr-2', {
        itemId: 'item-1',
        fromQuantity: 1,
        toQuantity: 5,
        price: '1400',
      })
      .subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/listas-precio/l-1/precios/pr-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ data: { id: 'pr-2', item_id: 'item-1', precio_cents: 140000 } });

    service.deletePrice('l-1', 'pr-2').subscribe();
    const remove = httpMock.expectOne('https://api.test/catalog/listas-precio/l-1/precios/pr-2');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas sin id', () => {
    build();
    let error: Error | undefined;

    service.listPriceLists().subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio')
      .flush({ mensaje: 'Sin permiso' }, { status: 403, statusText: 'Forbidden' });

    expect(error?.message).toBe('Sin permiso');
  });

  it('debe traducir los errores de cada mutación', () => {
    build();

    let error: Error | undefined;
    service
      .createPriceList({
        code: 'mayorista',
        name: 'Mayorista',
        description: '',
        currency: 'NIO',
        segmentCode: '',
        isDefault: false,
        active: true,
      })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo crear la lista de precio.');

    service
      .updatePriceList('l-1', {
        code: 'mayorista',
        name: 'Mayorista',
        description: '',
        currency: 'NIO',
        segmentCode: '',
        isDefault: false,
        active: true,
      })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo actualizar la lista de precio.');

    service.listPrices('l-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudieron cargar los precios de la lista.');

    service
      .createPrice('l-1', { itemId: 'item-1', fromQuantity: 1, toQuantity: null, price: '1' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo agregar el precio.');

    service
      .updatePrice('l-1', 'pr-1', {
        itemId: 'item-1',
        fromQuantity: 1,
        toQuantity: null,
        price: '1',
      })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios/pr-1')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo actualizar el precio.');

    service.deletePrice('l-1', 'pr-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios/pr-1')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo eliminar el precio.');
  });

  it('debe rechazar respuestas sin id en listas y precios', () => {
    build();
    let listError: Error | undefined;
    let priceError: Error | undefined;

    service
      .createPriceList({
        code: 'mayorista',
        name: 'Mayorista',
        description: '',
        currency: 'NIO',
        segmentCode: '',
        isDefault: false,
        active: true,
      })
      .subscribe({ error: (err: Error) => (listError = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio')
      .flush({ data: { nombre: 'sin id' } });
    expect(listError?.message).toBe('No se pudo interpretar la lista de precio.');

    service
      .createPrice('l-1', { itemId: 'item-1', fromQuantity: 1, toQuantity: null, price: '1' })
      .subscribe({ error: (err: Error) => (priceError = err) });
    httpMock
      .expectOne('https://api.test/catalog/listas-precio/l-1/precios')
      .flush({ data: { id: 'sin-item' } });
    expect(priceError?.message).toBe('No se pudo interpretar el precio.');
  });

  it('debe listar, crear, actualizar y eliminar tarifas', () => {
    build();

    service.listTariffs('item-1').subscribe();
    httpMock
      .expectOne('https://api.test/catalog/items/item-1/tarifas')
      .flush({ data: [{ id: 't-1', item_id: 'item-1', desde: '2026-1-1', hasta: '2026-1-2' }] });

    service
      .createTariff('item-1', { from: '2026-12-01', to: '2026-12-31', price: '250' })
      .subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas');
    expect(create.request.method).toBe('POST');
    create.flush({
      data: { id: 't-2', item_id: 'item-1', desde: '2026-12-01', hasta: '2026-12-31' },
    });

    service
      .updateTariff('item-1', 't-2', { from: '2026-12-01', to: '2026-12-31', price: '300' })
      .subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas/t-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({
      data: { id: 't-2', item_id: 'item-1', desde: '2026-12-01', hasta: '2026-12-31' },
    });

    service.deleteTariff('item-1', 't-2').subscribe();
    const remove = httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas/t-2');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe listar, crear, actualizar y eliminar escalas', () => {
    build();

    service.listScales('item-1').subscribe();
    httpMock
      .expectOne('https://api.test/catalog/items/item-1/escalas')
      .flush({ data: [{ id: 's-1', item_id: 'item-1', precio_cents: 100 }] });

    service.createScale('item-1', { fromQuantity: 1, toQuantity: null, price: '10' }).subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/items/item-1/escalas');
    expect(create.request.method).toBe('POST');
    create.flush({ data: { id: 's-2', item_id: 'item-1', precio_cents: 1000 } });

    service
      .updateScale('item-1', 's-2', { fromQuantity: 1, toQuantity: 5, price: '9' })
      .subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/items/item-1/escalas/s-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ data: { id: 's-2', item_id: 'item-1', precio_cents: 900 } });

    service.deleteScale('item-1', 's-2').subscribe();
    const remove = httpMock.expectOne('https://api.test/catalog/items/item-1/escalas/s-2');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir los errores de tarifas y escalas', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.listTariffs('item-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar las tarifas.');

    service
      .createTariff('item-1', { from: '2026-1-1', to: '2026-1-2', price: '1' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas').flush('boom', boom);
    expect(error?.message).toBe('No se pudo crear la tarifa.');

    service
      .updateTariff('item-1', 't-1', { from: '2026-1-1', to: '2026-1-2', price: '1' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas/t-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo actualizar la tarifa.');

    service.deleteTariff('item-1', 't-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/tarifas/t-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo eliminar la tarifa.');

    service.listScales('item-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/escalas').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar las escalas.');

    service
      .createScale('item-1', { fromQuantity: 1, toQuantity: null, price: '1' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/escalas').flush('boom', boom);
    expect(error?.message).toBe('No se pudo crear la escala.');

    service
      .updateScale('item-1', 's-1', { fromQuantity: 1, toQuantity: null, price: '1' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/escalas/s-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo actualizar la escala.');

    service.deleteScale('item-1', 's-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/item-1/escalas/s-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo eliminar la escala.');
  });
});
