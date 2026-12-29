import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReporteService } from './reporte.service';
import { environment } from '../../../../../../environments/environment';
import { RESUMEN_LOGISTICA_FIXTURE } from '../../adapters/fixtures/reporte.fixture';

describe('ReporteService', () => {
  let service: ReporteService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReporteService);
    httpMock = TestBed.inject(HttpTestingController);
  };
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => {
    environment.apiUrl = originalApiUrl;
  });

  it('debe cargar el resumen desenvolvido del envelope', () => {
    environment.apiUrl = 'https://api.test';
    build();
    let result: unknown;
    service.resumen().subscribe((resumen) => (result = resumen));
    httpMock
      .expectOne('https://api.test/logistica/reportes')
      .flush({ data: RESUMEN_LOGISTICA_FIXTURE, meta: {} });
    expect(result).toMatchObject({ totalShipments: 12, entregada: 6, montoEntregado: 6800 });
  });

  it('debe traducir errores y fallar sin apiUrl', () => {
    environment.apiUrl = 'https://api.test';
    build();
    const errors: Error[] = [];
    service.resumen().subscribe({ error: (e: Error) => errors.push(e) });
    httpMock
      .expectOne('https://api.test/logistica/reportes')
      .flush({ mensaje: 'Sin acceso.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors[0].message).toBe('Sin acceso.');
    environment.apiUrl = '';
    const missing: Error[] = [];
    service.resumen().subscribe({ error: (e: Error) => missing.push(e) });
    expect(missing[0].message).toContain('apiUrl no configurado');
  });
});
