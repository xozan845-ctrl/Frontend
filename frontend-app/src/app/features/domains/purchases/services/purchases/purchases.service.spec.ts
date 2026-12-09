import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PurchasesService } from './purchases.service';
import { environment } from '../../../../../../environments/environment';

describe('PurchasesService', () => {
  let service: PurchasesService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PurchasesService);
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

  it('debe listar, crear y eliminar proveedores', () => {
    build();

    service.listSuppliers().subscribe();
    httpMock
      .expectOne('https://api.test/comercio/proveedores')
      .flush([{ id: 'sup-1', name: 'Distribuidora' }]);

    service.createSupplier({ name: ' Distribuidora ' }).subscribe();
    const create = httpMock.expectOne('https://api.test/comercio/proveedores');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ name: 'Distribuidora' });
    create.flush({ id: 'sup-1', name: 'Distribuidora' });

    service.removeSupplier('sup-1').subscribe();
    const remove = httpMock.expectOne('https://api.test/comercio/proveedores/sup-1');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas sin id', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.listSuppliers().subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/comercio/proveedores').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar los proveedores.');

    service
      .createSupplier({ name: 'Proveedor' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/comercio/proveedores').flush({ name: 'sin id' });
    expect(error?.message).toBe('No se pudo interpretar el proveedor.');

    service.removeSupplier('sup-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/comercio/proveedores/sup-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo eliminar el proveedor.');
  });
});
