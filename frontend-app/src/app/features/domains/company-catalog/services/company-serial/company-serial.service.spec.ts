import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanySerialService } from './company-serial.service';
import { environment } from '../../../../../../environments/environment';
import type { CompanySerialUnitFormValue } from '../../models/company-serial.model';

const FORM: CompanySerialUnitFormValue = {
  serial: 'SN-1',
  imei: '',
  locationId: '',
  status: 'disponible',
};

describe('CompanySerialService', () => {
  let service: CompanySerialService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanySerialService);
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

  it('debe listar, crear y actualizar series', () => {
    build();

    service.list('p-1').subscribe();
    httpMock
      .expectOne('https://api.test/catalog/items/p-1/series')
      .flush({ data: [{ id: 'u-1', item_id: 'p-1', serial: 'SN-1' }] });

    service.create('p-1', FORM).subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/items/p-1/series');
    expect(create.request.method).toBe('POST');
    create.flush({ data: { id: 'u-2', item_id: 'p-1', serial: 'SN-1' } });

    service.update('u-2', FORM).subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/series/u-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ data: { id: 'u-2', item_id: 'p-1', serial: 'SN-1' } });
  });

  it('debe activar y desactivar la serialización', () => {
    build();
    let enabled = false;

    service.setSerialization('p-1', true).subscribe((value) => (enabled = value));
    const request = httpMock.expectOne('https://api.test/catalog/items/p-1/serializacion');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ activo: true });
    request.flush({ data: { item_id: 'p-1', track_serial: true } });

    expect(enabled).toBe(true);
  });

  it('debe traducir errores y rechazar respuestas sin serial', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.list('p-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/p-1/series').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar las unidades serializadas.');

    service.create('p-1', FORM).subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/items/p-1/series')
      .flush({ data: { id: 'sin-serial' } });
    expect(error?.message).toBe('No se pudo interpretar la unidad serializada.');

    service.setSerialization('p-1', false).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/p-1/serializacion').flush('boom', boom);
    expect(error?.message).toBe('No se pudo cambiar la serialización.');
  });
});
