import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyLocationService } from './company-location.service';
import { environment } from '../../../../../../environments/environment';
import type {
  CompanyLocationFormValue,
  CompanyTransferFormValue,
} from '../../models/company-location.model';

const FORM: CompanyLocationFormValue = {
  code: 'BOD-01',
  name: 'Bodega',
  type: 'bodega',
  address: '',
  isDefault: true,
  active: true,
};

const TRANSFER: CompanyTransferFormValue = {
  itemId: 'p-1',
  originId: 'loc-1',
  destinationId: 'loc-2',
  quantity: 3,
};

describe('CompanyLocationService', () => {
  let service: CompanyLocationService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyLocationService);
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

  it('debe listar, crear y actualizar ubicaciones', () => {
    build();

    service.list().subscribe();
    httpMock
      .expectOne('https://api.test/admin/ubicaciones')
      .flush([{ id: 'loc-1', codigo: 'BOD-01', nombre: 'Bodega' }]);

    service.create(FORM).subscribe();
    const create = httpMock.expectOne('https://api.test/admin/ubicaciones');
    expect(create.request.method).toBe('POST');
    create.flush({ id: 'loc-2', codigo: 'BOD-01', nombre: 'Bodega' });

    service.update('loc-2', FORM).subscribe();
    const update = httpMock.expectOne('https://api.test/admin/ubicaciones/loc-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ id: 'loc-2', codigo: 'BOD-01', nombre: 'Bodega' });
  });

  it('debe consultar stock y transferir', () => {
    build();

    service.stockByLocation('loc-1').subscribe();
    httpMock
      .expectOne('https://api.test/admin/ubicaciones/loc-1/stock')
      .flush([
        { ubicacion_id: 'loc-1', item_id: 'p-1', sku: 'SKU-1', nombre: 'Producto', stock: 5 },
      ]);

    service.stockByItem('p-1').subscribe();
    httpMock
      .expectOne('https://api.test/admin/ubicaciones/items/p-1/stock')
      .flush([{ ubicacion_id: 'loc-1', item_id: 'p-1', stock: 5 }]);

    service.setStock('loc-1', 'p-1', 8).subscribe();
    const setStock = httpMock.expectOne('https://api.test/admin/ubicaciones/loc-1/stock/p-1');
    expect(setStock.request.method).toBe('PUT');
    expect(setStock.request.body).toEqual({ stock: 8 });
    setStock.flush({
      ubicacion_id: 'loc-1',
      item_id: 'p-1',
      sku: 'SKU-1',
      nombre: 'Producto',
      stock: 8,
      stock_total: 8,
    });

    service.transfer(TRANSFER).subscribe();
    const transfer = httpMock.expectOne('https://api.test/admin/ubicaciones/transferencias');
    expect(transfer.request.method).toBe('POST');
    transfer.flush({ id: 'tr-1' });
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.list().subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/admin/ubicaciones').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar las ubicaciones.');

    service.create(FORM).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/admin/ubicaciones').flush({ id: 'sin-codigo' });
    expect(error?.message).toBe('No se pudo interpretar la ubicación.');

    service.setStock('loc-1', 'p-1', 1).subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/admin/ubicaciones/loc-1/stock/p-1')
      .flush({ item_id: 'p-1' });
    expect(error?.message).toBe('No se pudo interpretar el stock.');

    service.transfer(TRANSFER).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/admin/ubicaciones/transferencias').flush('boom', boom);
    expect(error?.message).toBe('No se pudo transferir el stock.');
  });
});
