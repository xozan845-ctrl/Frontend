import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClientsService } from './clients.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const CLIENT = {
  id: 'client-1',
  name: 'Carla',
  phone: '',
  email: 'carla@correo.com',
  company: '',
  source: 'manual',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('ClientsService', () => {
  let service: ClientsService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClientsService);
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

  it('debe listar, crear e importar clientes', () => {
    build();

    let listed = 0;
    service.listClients().subscribe((items) => (listed = items.length));
    httpMock.expectOne(`${BASE}/comercio/clientes`).flush({ data: [CLIENT], meta: {} });

    let createdId = '';
    service.createClient({ name: ' Carla ', email: ' CARLA@CORREO.COM ' }).subscribe((client) => {
      createdId = client.id;
    });
    const create = httpMock.expectOne(`${BASE}/comercio/clientes`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ name: 'Carla', email: 'carla@correo.com' });
    create.flush({ data: CLIENT, meta: {} });

    let imported = 0;
    service.importClients([{ name: 'Carla' }]).subscribe((result) => {
      imported = result.imported;
    });
    const importRequest = httpMock.expectOne(`${BASE}/comercio/clientes/importar`);
    expect(importRequest.request.method).toBe('POST');
    expect(importRequest.request.body).toEqual({
      clientes: [{ name: 'Carla', phone: '', email: '', company: '', buyerId: '' }],
    });
    importRequest.flush({ data: { imported: 1, skipped: 0, errors: [] }, meta: {} });
    expect([listed, createdId, imported]).toEqual([1, 'client-1', 1]);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listClients().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/clientes`).flush('boom', boom);

    service
      .createClient({ name: 'Carla' })
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/clientes`).flush({ id: 'sin nombre' });

    service
      .importClients([{ name: 'Carla' }])
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/clientes/importar`).flush('boom', boom);

    expect(errors).toEqual([
      'No se pudieron cargar los clientes.',
      'No se pudo interpretar el cliente.',
      'No se pudieron importar los clientes.',
    ]);
  });
});
