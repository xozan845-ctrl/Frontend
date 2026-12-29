import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { IncidenciaService } from './incidencia.service';
import { environment } from '../../../../../../environments/environment';
import { INCIDENCIAS_FIXTURE } from '../../adapters/fixtures/incidencia.fixture';

describe('IncidenciaService', () => {
  let service: IncidenciaService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const envelope = (data: unknown) => ({
    data,
    meta: {
      timestamp: '2026-12-29T12:00:00.000Z',
      path: '/api/v2/field/incidencias',
      method: 'GET',
      statusCode: 200,
    },
  });

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IncidenciaService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar incidencias', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.list().subscribe((incidents) => (result = incidents));

    httpMock.expectOne('https://api.test/field/incidencias').flush(envelope(INCIDENCIAS_FIXTURE));

    expect(result).toHaveLength(2);
  });

  it('debe reportar una incidencia nueva', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .create({ type: 'clima', description: 'Lluvia fuerte', routeId: 'ruta-1' })
      .subscribe((incident) => (result = incident));

    const request = httpMock.expectOne('https://api.test/field/incidencias');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      tipo: 'clima',
      descripcion: 'Lluvia fuerte',
      rutaId: 'ruta-1',
    });
    request.flush(
      envelope({
        ...INCIDENCIAS_FIXTURE[0],
        id: 'incidencia-3',
        tipo: 'clima',
        estado: 'abierta',
        descripcion: 'Lluvia fuerte',
        ruta_id: 'ruta-1',
      }),
    );

    expect(result).toMatchObject({ id: 'incidencia-3', type: 'clima', status: 'abierta' });
  });

  it('debe actualizar estado y resolución', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .update('incidencia-1', { status: 'en_progreso', resolution: 'En taller' })
      .subscribe((incident) => (result = incident));

    const request = httpMock.expectOne('https://api.test/field/incidencias/incidencia-1');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ estado: 'en_progreso', resolucion: 'En taller' });
    request.flush(
      envelope({
        ...INCIDENCIAS_FIXTURE[0],
        estado: 'en_progreso',
        resolucion: 'En taller',
      }),
    );

    expect(result).toMatchObject({ id: 'incidencia-1', status: 'en_progreso' });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/incidencias')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });

    service.update('incidencia-1', { status: 'resuelta' }).subscribe({
      error: (e: Error) => errors.push(e),
    });
    httpMock
      .expectOne('https://api.test/field/incidencias/incidencia-1')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(errors[0].message).toBe('Sin acceso.');
    expect(errors[1].message).toBe('No se pudo actualizar la incidencia.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    service.update('incidencia-1', { status: 'resuelta' }).subscribe({
      error: (e: Error) => missing.push(e),
    });

    expect(missing).toHaveLength(2);
    missing.forEach((error) => expect(error.message).toContain('apiUrl no configurado'));
  });

  it('debe enviar y limpiar referencias al actualizar una incidencia', () => {
    environment.apiUrl = 'https://api.test';
    build();
    service
      .update('incidencia-1', {
        status: 'en_progreso',
        personalId: 'personal-2',
        vehicleId: '',
        routeId: 'ruta-2',
      })
      .subscribe();
    const request = httpMock.expectOne('https://api.test/field/incidencias/incidencia-1');
    expect(request.request.body).toEqual({
      estado: 'en_progreso',
      personalId: 'personal-2',
      vehiculoId: null,
      rutaId: 'ruta-2',
    });
    request.flush({ data: { ...INCIDENCIAS_FIXTURE[0], estado: 'en_progreso' }, meta: {} });
  });
});
