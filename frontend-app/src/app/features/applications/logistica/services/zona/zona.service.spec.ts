import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ZonaService } from './zona.service';
import { environment } from '../../../../../../environments/environment';
import { ZONAS_FIXTURE } from '../../adapters/fixtures/zona.fixture';

describe('ZonaService', () => {
  let service: ZonaService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ZonaService);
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

  it('debe listar zonas tolerando el envelope', () => {
    build();
    let result: unknown;
    service.list().subscribe((zonas) => (result = zonas));
    httpMock.expectOne('https://api.test/logistica/zonas').flush({ data: ZONAS_FIXTURE, meta: {} });
    expect(result).toHaveLength(2);
  });

  it('debe crear una zona normalizando el payload', () => {
    build();
    let result: unknown;
    service
      .create({ nombre: '  Zona Sur ', codigo: ' SUR_2 ', color: ' #fff ' })
      .subscribe((zona) => (result = zona));
    const req = httpMock.expectOne('https://api.test/logistica/zonas');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Zona Sur',
      codigo: 'sur_2',
      color: '#fff',
      negocio_id: null,
    });
    req.flush({ data: { ...ZONAS_FIXTURE[0], id: 'zona-4', codigo: 'sur_2' }, meta: {} });
    expect(result).toMatchObject({ id: 'zona-4', codigo: 'sur_2' });
  });

  it('debe actualizar y eliminar una zona', () => {
    build();
    let actualizada: unknown;
    service
      .update('zona-1', { activo: false, codigo: 'CENTRO' })
      .subscribe((z) => (actualizada = z));
    const patch = httpMock.expectOne('https://api.test/logistica/zonas/zona-1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ codigo: 'centro', activo: false });
    patch.flush({ data: { ...ZONAS_FIXTURE[0], activo: false }, meta: {} });
    expect(actualizada).toMatchObject({ id: 'zona-1', activo: false });

    let eliminada = false;
    service.remove('zona-1').subscribe(() => (eliminada = true));
    const del = httpMock.expectOne('https://api.test/logistica/zonas/zona-1');
    expect(del.request.method).toBe('DELETE');
    del.flush({ data: { id: 'zona-1', eliminado: true }, meta: {} });
    expect(eliminada).toBe(true);
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    build();
    const errors: Error[] = [];
    service.list().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/zonas')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors[0].message).toBe('Sin acceso.');

    const createErrors: Error[] = [];
    service
      .create({ nombre: 'A', codigo: 'aa' })
      .subscribe({ error: (e: Error) => createErrors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/zonas')
      .flush({ mensaje: 'Código duplicado.' }, { status: 409, statusText: 'Conflict' });
    expect(createErrors[0].message).toBe('Código duplicado.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });

  it('debe traducir errores de todas las operaciones y fallar sin apiUrl', () => {
    build();
    const listErrors: Error[] = [];
    service.list().subscribe({ error: (e: Error) => listErrors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/zonas')
      .flush({ mensaje: 'Sin permiso.' }, { status: 403, statusText: 'Forbidden' });
    expect(listErrors[0].message).toBe('Sin permiso.');

    const createErrors: Error[] = [];
    service
      .create({ nombre: 'Zona', codigo: 'zona' })
      .subscribe({ error: (e: Error) => createErrors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/zonas')
      .flush({ mensaje: 'Duplicada.' }, { status: 409, statusText: 'Conflict' });
    expect(createErrors[0].message).toBe('Duplicada.');

    const updateErrors: Error[] = [];
    service
      .update('zona-1', { nombre: 'Nueva', codigo: 'nueva', color: '', activo: true })
      .subscribe({ error: (e: Error) => updateErrors.push(e) });
    const patch = httpMock.expectOne('https://api.test/logistica/zonas/zona-1');
    expect(patch.request.body).toEqual({
      nombre: 'Nueva',
      codigo: 'nueva',
      color: null,
      activo: true,
    });
    patch.flush({ mensaje: 'No existe.' }, { status: 404, statusText: 'Not Found' });
    expect(updateErrors[0].message).toBe('No existe.');

    const removeErrors: Error[] = [];
    service.remove('zona-1').subscribe({ error: (e: Error) => removeErrors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/zonas/zona-1')
      .flush({ mensaje: 'No se pudo.' }, { status: 500, statusText: 'Error' });
    expect(removeErrors[0].message).toBe('No se pudo.');

    const emptyResponse: Error[] = [];
    service
      .create({ nombre: 'Zona', codigo: 'zona' })
      .subscribe({ error: (e: Error) => emptyResponse.push(e) });
    httpMock.expectOne('https://api.test/logistica/zonas').flush({});
    expect(emptyResponse[0].message).toBe('No se pudo interpretar la zona creada.');

    environment.apiUrl = '';
    const missingList: Error[] = [];
    service.list().subscribe({ error: (e: Error) => missingList.push(e) });
    expect(missingList[0].message).toContain('apiUrl no configurado');
    const missingCreate: Error[] = [];
    service
      .create({ nombre: 'A', codigo: 'aa' })
      .subscribe({ error: (e: Error) => missingCreate.push(e) });
    expect(missingCreate[0].message).toContain('apiUrl no configurado');
    const missingUpdate: Error[] = [];
    service
      .update('zona-1', { activo: false })
      .subscribe({ error: (e: Error) => missingUpdate.push(e) });
    expect(missingUpdate[0].message).toContain('apiUrl no configurado');
    const missingRemove: Error[] = [];
    service.remove('zona-1').subscribe({ error: (e: Error) => missingRemove.push(e) });
    expect(missingRemove[0].message).toContain('apiUrl no configurado');
  });
});
