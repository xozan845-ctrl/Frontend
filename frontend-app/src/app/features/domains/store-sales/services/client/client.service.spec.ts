import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClientService } from './client.service';
import { environment } from '../../../../../../environments/environment';
import { PosClient } from '../../models/vendor-order.model';

describe('ClientService', () => {
  let service: ClientService;
  let httpMock: HttpTestingController;

  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClientService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    environment.apiUrl = 'https://api.test';
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe buscar clientes en /comercio/clientes y filtrar por el término', () => {
    build();
    let clients: unknown;

    service.searchClients('carla').subscribe((result) => (clients = result));

    const request = httpMock.expectOne('https://api.test/comercio/clientes');
    expect(request.request.method).toBe('GET');
    request.flush({
      data: [
        { id: '7', name: 'Carla López', phone: '+505 8765', email: 'carla@test.com' },
        { id: '8', name: 'Miguel Ruiz', phone: '', email: '' },
      ],
    });

    expect(clients).toEqual([
      {
        id: '7',
        code: '',
        name: 'Carla López',
        phone: '+505 8765',
        email: 'carla@test.com',
      },
    ]);
    httpMock.verify();
  });

  it('debe crear un cliente (POST /comercio/clientes)', () => {
    build();
    let client: PosClient | undefined;

    service
      .createClient({ name: 'Nuevo Cliente', phone: '+505 1111 2222', email: 'nuevo@correo.com' })
      .subscribe((result) => (client = result));

    const request = httpMock.expectOne('https://api.test/comercio/clientes');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Nuevo Cliente',
      phone: '+505 1111 2222',
      email: 'nuevo@correo.com',
    });
    request.flush({
      data: {
        id: 'vc-9',
        name: 'Nuevo Cliente',
        phone: '+505 1111 2222',
        email: 'nuevo@correo.com',
      },
    });

    expect(client?.name).toBe('Nuevo Cliente');
    expect(client?.email).toBe('nuevo@correo.com');
    httpMock.verify();
  });

  it('debe degradar si la respuesta de creación no trae cliente interpretable', () => {
    build();
    let error: Error | undefined;

    service
      .createClient({ name: 'X', phone: '', email: '' })
      .subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/comercio/clientes').flush({ sin: 'id' });

    expect(error?.message).toBe('No se pudo interpretar el cliente creado.');
  });

  it('debe traducir el fallo del listado a un mensaje de negocio', () => {
    build();
    let error: Error | undefined;

    service.searchClients('').subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/comercio/clientes')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(error?.message).toBe('No se pudieron cargar los clientes.');
  });

  it('debe exigir apiUrl configurada cuando el entorno no define backend', () => {
    environment.apiUrl = '';
    build();
    const errors: string[] = [];

    service.searchClients('x').subscribe({ error: (err: Error) => errors.push(err.message) });
    service
      .createClient({ name: 'X', phone: '', email: '' })
      .subscribe({ error: (err: Error) => errors.push(err.message) });

    expect(errors).toHaveLength(2);
    expect(errors.every((message) => message.includes('apiUrl no configurado'))).toBe(true);
  });
});
