import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RutaService } from './ruta.service';
import { environment } from '../../../../../../environments/environment';
import { RUTAS_FIXTURE } from '../../adapters/fixtures/ruta.fixture';

describe('RutaService', () => {
  let service: RutaService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const envelope = (data: unknown) => ({
    data,
    meta: {
      timestamp: '2026-12-29T12:00:00.000Z',
      path: '/api/v2/field/rutas',
      method: 'GET',
      statusCode: 200,
    },
  });

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RutaService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe listar rutas con paradas', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.list().subscribe((routes) => (result = routes));

    httpMock.expectOne('https://api.test/field/rutas').flush(envelope(RUTAS_FIXTURE));

    expect(result).toHaveLength(1);
  });

  it('debe crear una ruta y desenvolver la respuesta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .create({ name: 'Ruta Norte', description: 'Nueva' })
      .subscribe((route) => (result = route));

    const request = httpMock.expectOne('https://api.test/field/rutas');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nombre: 'Ruta Norte', descripcion: 'Nueva' });
    request.flush(envelope({ ...RUTAS_FIXTURE[0], id: 'ruta-2', nombre: 'Ruta Norte' }));

    expect(result).toMatchObject({ id: 'ruta-2', name: 'Ruta Norte' });
  });

  it('debe agregar una parada y desenvolver la respuesta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .addStop('ruta-1', { name: 'Cliente Nuevo', address: 'Calle 2', order: 2, type: 'cliente' })
      .subscribe((stop) => (result = stop));

    const request = httpMock.expectOne('https://api.test/field/rutas/ruta-1/paradas');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      nombre: 'Cliente Nuevo',
      direccion: 'Calle 2',
      orden: 2,
      tipo: 'cliente',
    });
    const base = RUTAS_FIXTURE[0].paradas[0];
    request.flush(
      envelope({ ...base, id: 'parada-2', nombre: 'Cliente Nuevo', ruta_id: 'ruta-1' }),
    );

    expect(result).toMatchObject({ id: 'parada-2', name: 'Cliente Nuevo', routeId: 'ruta-1' });
  });

  it('debe actualizar el estado de una ruta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service.updateStatus('ruta-1', 'en_curso').subscribe((route) => (result = route));

    const request = httpMock.expectOne('https://api.test/field/rutas/ruta-1');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ estado: 'en_curso' });
    request.flush(envelope({ ...RUTAS_FIXTURE[0], estado: 'en_curso', paradas: undefined }));

    expect(result).toMatchObject({ id: 'ruta-1', status: 'en_curso' });
  });

  it('debe actualizar una parada con nombre y completada', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;

    service
      .updateStop('ruta-1', 'parada-1', { name: 'Farmacia Central', completed: true })
      .subscribe((stop) => (result = stop));

    const request = httpMock.expectOne('https://api.test/field/rutas/ruta-1/paradas/parada-1');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      nombre: 'Farmacia Central',
      completada: true,
    });
    request.flush(envelope({ ...RUTAS_FIXTURE[0].paradas[0], completada: true }));

    expect(result).toMatchObject({ id: 'parada-1', completed: true });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];

    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas')
      .flush({ mensaje: 'Sin ruta.' }, { status: 404, statusText: 'Not Found' });

    service.updateStatus('ruta-1', 'cancelada').subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1')
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(errors[0].message).toBe('Sin ruta.');
    expect(errors[1].message).toBe('No se pudo actualizar la ruta.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    service.updateStop('ruta-1', 'parada-1', { name: 'P', completed: true }).subscribe({
      error: (e: Error) => missing.push(e),
    });

    expect(missing).toHaveLength(2);
    missing.forEach((error) => expect(error.message).toContain('apiUrl no configurado'));
  });

  it('debe editar, asignar y eliminar una ruta', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let editada: unknown;
    service
      .updateRoute('ruta-1', { name: 'Ruta Nueva', description: 'Descripción' })
      .subscribe((route) => (editada = route));
    const patch = httpMock.expectOne('https://api.test/field/rutas/ruta-1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ nombre: 'Ruta Nueva', descripcion: 'Descripción' });
    patch.flush(envelope({ ...RUTAS_FIXTURE[0], nombre: 'Ruta Nueva', paradas: undefined }));
    expect(editada).toMatchObject({ id: 'ruta-1', name: 'Ruta Nueva' });

    let asignada: unknown;
    service
      .assignRoute('ruta-1', { personalIds: ['personal-1', 'personal-2'], vehicleId: 'vehiculo-2' })
      .subscribe((route) => (asignada = route));
    const assign = httpMock.expectOne('https://api.test/field/rutas/ruta-1/asignar');
    expect(assign.request.method).toBe('POST');
    expect(assign.request.body).toEqual({
      personalIds: ['personal-1', 'personal-2'],
      vehiculoId: 'vehiculo-2',
    });
    assign.flush(
      envelope({
        ...RUTAS_FIXTURE[0],
        personal_asignado_ids: ['personal-1', 'personal-2'],
        vehiculo_asignado_id: 'vehiculo-2',
        paradas: undefined,
      }),
    );
    expect(asignada).toMatchObject({ assignedPersonalIds: ['personal-1', 'personal-2'] });

    let eliminada = false;
    service.deleteRoute('ruta-1').subscribe(() => (eliminada = true));
    const del = httpMock.expectOne('https://api.test/field/rutas/ruta-1');
    expect(del.request.method).toBe('DELETE');
    del.flush({ data: { ok: true }, meta: {} });
    expect(eliminada).toBe(true);

    service.assignRoute('ruta-1', { personalIds: [], vehicleId: null }).subscribe();
    const assignSinVehiculo = httpMock.expectOne('https://api.test/field/rutas/ruta-1/asignar');
    expect(assignSinVehiculo.request.body).toEqual({ personalIds: [] });
    assignSinVehiculo.flush(envelope({ ...RUTAS_FIXTURE[0], paradas: undefined }));
  });

  it('debe incluir vínculo de envío y POD al agregar una parada', () => {
    environment.apiUrl = 'https://api.test';
    build();
    service
      .addStop('ruta-1', {
        name: 'Cliente Logístico',
        order: 3,
        type: 'logistica',
        envioId: 'e-1',
        podReceptor: 'Ana',
        podNotas: 'Recibido',
      })
      .subscribe();
    const request = httpMock.expectOne('https://api.test/field/rutas/ruta-1/paradas');
    expect(request.request.body).toEqual({
      nombre: 'Cliente Logístico',
      orden: 3,
      tipo: 'logistica',
      envioId: 'e-1',
      podReceptor: 'Ana',
      podNotas: 'Recibido',
    });
    request.flush(envelope({ ...RUTAS_FIXTURE[0].paradas[0], id: 'parada-3' }));
  });

  it('debe traducir errores de edición, asignación y baja', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];
    service
      .updateRoute('ruta-1', { name: 'X', description: '' })
      .subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1')
      .flush({ mensaje: 'Sin permiso.' }, { status: 403, statusText: 'Forbidden' });
    service
      .assignRoute('ruta-1', { personalIds: [], vehicleId: null })
      .subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1/asignar')
      .flush({ mensaje: 'No existe.' }, { status: 404, statusText: 'Not Found' });
    service.deleteRoute('ruta-1').subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1')
      .flush({ mensaje: 'Error.' }, { status: 500, statusText: 'Error' });
    expect(errors.map((e) => e.message)).toEqual(['Sin permiso.', 'No existe.', 'Error.']);

    environment.apiUrl = '';
    const missing: Error[] = [];
    service
      .updateRoute('ruta-1', { name: 'A', description: '' })
      .subscribe({ error: (e: Error) => missing.push(e) });
    service
      .assignRoute('ruta-1', { personalIds: [], vehicleId: null })
      .subscribe({ error: (e: Error) => missing.push(e) });
    service.deleteRoute('ruta-1').subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing).toHaveLength(3);
  });

  it('debe traducir errores y faltantes de apiUrl en todas las operaciones', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];
    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas')
      .flush({}, { status: 500, statusText: 'Error' });
    service
      .create({ name: 'Ruta', description: '' })
      .subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas')
      .flush({}, { status: 400, statusText: 'Bad' });
    service.addStop('ruta-1', { name: 'P' }).subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1/paradas')
      .flush({}, { status: 400, statusText: 'Bad' });
    service.updateStop('ruta-1', 'p-1', { name: 'P', completed: true }).subscribe({
      error: (e: Error) => errors.push(e),
    });
    httpMock
      .expectOne('https://api.test/field/rutas/ruta-1/paradas/p-1')
      .flush({}, { status: 400, statusText: 'Bad' });
    expect(errors).toHaveLength(4);
    errors.forEach((error) => expect(error.message.length).toBeGreaterThan(0));

    const emptyErrors: Error[] = [];
    service
      .create({ name: 'Ruta', description: '' })
      .subscribe({ error: (e: Error) => emptyErrors.push(e) });
    httpMock.expectOne('https://api.test/field/rutas').flush({});
    service
      .addStop('ruta-1', { name: 'P' })
      .subscribe({ error: (e: Error) => emptyErrors.push(e) });
    httpMock.expectOne('https://api.test/field/rutas/ruta-1/paradas').flush({});
    service.updateStop('ruta-1', 'p-1', { name: 'P', completed: false }).subscribe({
      error: (e: Error) => emptyErrors.push(e),
    });
    httpMock.expectOne('https://api.test/field/rutas/ruta-1/paradas/p-1').flush({});
    expect(emptyErrors).toHaveLength(3);

    environment.apiUrl = '';
    const missing: Error[] = [];
    service
      .create({ name: 'R', description: '' })
      .subscribe({ error: (e: Error) => missing.push(e) });
    service.addStop('ruta-1', { name: 'P' }).subscribe({ error: (e: Error) => missing.push(e) });
    service.updateStatus('ruta-1', 'en_curso').subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing).toHaveLength(3);
  });
});
