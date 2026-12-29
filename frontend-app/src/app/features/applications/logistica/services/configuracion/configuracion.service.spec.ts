import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ConfiguracionService } from './configuracion.service';
import { environment } from '../../../../../../environments/environment';
import { CONFIGURACION_FIXTURE } from '../../adapters/fixtures/configuracion.fixture';

describe('ConfiguracionService', () => {
  let service: ConfiguracionService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ConfiguracionService);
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

  it('debe obtener la configuración desenvolvuelta del envelope', () => {
    build();
    let result: unknown;
    service.obtener().subscribe((config) => (result = config));
    httpMock
      .expectOne('https://api.test/logistica/configuracion')
      .flush({ data: CONFIGURACION_FIXTURE, meta: {} });
    expect(result).toMatchObject({ companyId: 'empresa-demo', configurada: true });
  });

  it('debe guardar cambios normalizando campos vacíos a null', () => {
    build();
    let result: unknown;
    service
      .actualizar({
        nombreOperacion: '  Operación Norte ',
        telefonoContacto: '   ',
        correoContacto: 'ops@norte.test',
        horaCorte: ' 18:30 ',
        permitirContraentrega: true,
        notificarIncidencias: false,
      })
      .subscribe((config) => (result = config));
    const req = httpMock.expectOne('https://api.test/logistica/configuracion');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      nombre_operacion: 'Operación Norte',
      telefono_contacto: null,
      correo_contacto: 'ops@norte.test',
      hora_corte: '18:30',
      permitir_contraentrega: true,
      notificar_incidencias: false,
    });
    req.flush({
      data: {
        ...CONFIGURACION_FIXTURE,
        nombre_operacion: 'Operación Norte',
        telefono_contacto: null,
        correo_contacto: 'ops@norte.test',
        hora_corte: '18:30',
        permitir_contraentrega: true,
        notificar_incidencias: false,
      },
      meta: {},
    });
    expect(result).toMatchObject({
      nombreOperacion: 'Operación Norte',
      permitirContraentrega: true,
    });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    build();
    const errors: Error[] = [];
    service.obtener().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/configuracion')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors[0].message).toBe('Sin acceso.');

    const saveErrors: Error[] = [];
    service
      .actualizar({
        nombreOperacion: 'X',
        telefonoContacto: '',
        correoContacto: '',
        horaCorte: '',
        permitirContraentrega: false,
        notificarIncidencias: true,
      })
      .subscribe({ error: (e: Error) => saveErrors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/configuracion')
      .flush({ mensaje: 'Validación.' }, { status: 400, statusText: 'Bad Request' });
    expect(saveErrors[0].message).toBe('Validación.');

    environment.apiUrl = '';
    const missing: Error[] = [];
    service.obtener().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });
});
