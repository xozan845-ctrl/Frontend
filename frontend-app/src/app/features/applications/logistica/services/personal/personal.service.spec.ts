import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PersonalService } from './personal.service';
import { environment } from '../../../../../../environments/environment';
import { PERSONAL_FIXTURE } from '../../adapters/fixtures/personal.fixture';

describe('PersonalService', () => {
  let service: PersonalService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const envelope = (data: unknown) => ({
    data,
    meta: {
      timestamp: '2026-12-29T12:00:00.000Z',
      path: '/api/v2/field/personal',
      method: 'POST',
      statusCode: 200,
    },
  });

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PersonalService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar el personal del tenant', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.list().subscribe((employees) => (result = employees));

    httpMock.expectOne('https://api.test/field/personal').flush(PERSONAL_FIXTURE);

    expect(result).toHaveLength(2);
  });

  it('debe crear un colaborador y desenvolver la respuesta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .create({
        name: 'Carla',
        lastName: 'Ruiz',
        cargo: 'conductor',
        phone: '8888',
        email: 'carla@test.dev',
      })
      .subscribe((employee) => (result = employee));

    const request = httpMock.expectOne('https://api.test/field/personal');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      nombre: 'Carla',
      apellido: 'Ruiz',
      cargo: 'conductor',
      telefono: '8888',
      email: 'carla@test.dev',
    });
    request.flush(
      envelope({
        ...PERSONAL_FIXTURE[0],
        id: 'personal-3',
        nombre: 'Carla',
        apellido: 'Ruiz',
        cargo: 'conductor',
        estado: 'activo',
      }),
    );

    expect(result).toMatchObject({ id: 'personal-3', name: 'Carla', lastName: 'Ruiz' });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/personal')
      .flush({ mensaje: 'Sin personal.' }, { status: 403, statusText: 'Forbidden' });

    expect(errors[0].message).toBe('Sin personal.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });

  it('debe actualizar y eliminar un colaborador', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let actualizado: unknown;
    service
      .update('personal-1', {
        name: 'Ana María',
        lastName: '',
        cargo: 'supervisor',
        status: 'activo',
        phone: '',
        email: 'ana@nueva.test',
      })
      .subscribe((employee) => (actualizado = employee));
    const patch = httpMock.expectOne('https://api.test/field/personal/personal-1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({
      nombre: 'Ana María',
      apellido: null,
      cargo: 'supervisor',
      estado: 'activo',
      telefono: null,
      email: 'ana@nueva.test',
    });
    patch.flush(
      envelope({
        ...PERSONAL_FIXTURE[0],
        nombre: 'Ana María',
        cargo: 'supervisor',
        estado: 'activo',
      }),
    );
    expect(actualizado).toMatchObject({ name: 'Ana María', status: 'activo' });

    let eliminado = false;
    service.remove('personal-1').subscribe(() => (eliminado = true));
    const del = httpMock.expectOne('https://api.test/field/personal/personal-1');
    expect(del.request.method).toBe('DELETE');
    del.flush({ data: { ok: true }, meta: {} });
    expect(eliminado).toBe(true);
  });

  it('debe traducir errores de actualización, baja y respuestas vacías', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const updateErrors: Error[] = [];
    service
      .update('personal-1', { status: 'inactivo' })
      .subscribe({ error: (e: Error) => updateErrors.push(e) });
    httpMock
      .expectOne('https://api.test/field/personal/personal-1')
      .flush({ mensaje: 'No existe.' }, { status: 404, statusText: 'Not Found' });
    expect(updateErrors[0].message).toBe('No existe.');

    const removeErrors: Error[] = [];
    service.remove('personal-1').subscribe({ error: (e: Error) => removeErrors.push(e) });
    httpMock
      .expectOne('https://api.test/field/personal/personal-1')
      .flush({ mensaje: 'Sin permiso.' }, { status: 403, statusText: 'Forbidden' });
    expect(removeErrors[0].message).toBe('Sin permiso.');

    const emptyErrors: Error[] = [];
    service
      .update('personal-1', { cargo: 'auxiliar' })
      .subscribe({ error: (e: Error) => emptyErrors.push(e) });
    httpMock.expectOne('https://api.test/field/personal/personal-1').flush({});
    expect(emptyErrors[0].message).toBe('No se pudo interpretar el colaborador.');

    environment.apiUrl = '';
    const missingUpdate: Error[] = [];
    service
      .update('personal-1', { status: 'activo' })
      .subscribe({ error: (e: Error) => missingUpdate.push(e) });
    expect(missingUpdate[0].message).toContain('apiUrl no configurado');
    const missingRemove: Error[] = [];
    service.remove('personal-1').subscribe({ error: (e: Error) => missingRemove.push(e) });
    expect(missingRemove[0].message).toContain('apiUrl no configurado');
  });
});
