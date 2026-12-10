import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FiscalConfigService } from './fiscal-config.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const CONFIG = {
  empresa_id: 'e-1',
  jurisdiccion: 'NI',
  facturacion_electronica: false,
  formato_pdf: false,
  proveedor_electronico: 'simulado',
  ambiente_electronico: 'pruebas',
  certificacion_estado: 'no_aplica',
  emite_comprobante_fiscal: false,
  tasa_iva: 0.15,
  moneda: 'C$',
  moneda_iso: 'NIO',
  locale: 'es-NI',
  zona_horaria: 'America/Managua',
  impuesto_activo: false,
  precios_con_impuesto: true,
};

describe('FiscalConfigService', () => {
  let service: FiscalConfigService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FiscalConfigService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    environment.apiUrl = BASE;
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe leer y guardar la configuración fiscal', () => {
    build();
    let jurisdiction = '';

    service.get().subscribe((config) => (jurisdiction = config.jurisdiction));
    httpMock.expectOne(`${BASE}/finanzas/configuracion-fiscal`).flush(CONFIG);

    service
      .save({
        jurisdiction: 'NI',
        eInvoicing: true,
        pdfFormat: true,
        provider: 'simulado',
        environment: 'pruebas',
        taxActive: true,
        pricesIncludeTax: true,
      })
      .subscribe();
    const request = httpMock.expectOne(`${BASE}/finanzas/configuracion-fiscal`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toMatchObject({ facturacion_electronica: true });
    request.flush({ ...CONFIG, facturacion_electronica: true });

    expect(jurisdiction).toBe('NI');
  });

  it('debe traducir errores y respuestas inválidas', () => {
    build();
    const errors: string[] = [];

    service.get().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/configuracion-fiscal`).flush({ sin: 'datos' });

    service
      .save({
        jurisdiction: 'NI',
        eInvoicing: true,
        pdfFormat: false,
        provider: 'simulado',
        environment: 'pruebas',
        taxActive: false,
        pricesIncludeTax: true,
      })
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne(`${BASE}/finanzas/configuracion-fiscal`)
      .flush({ mensaje: 'Falta la capacidad.' }, { status: 403, statusText: 'Forbidden' });

    expect(errors).toEqual([
      'No se pudo interpretar la configuración fiscal.',
      'Falta la capacidad.',
    ]);
  });
});
