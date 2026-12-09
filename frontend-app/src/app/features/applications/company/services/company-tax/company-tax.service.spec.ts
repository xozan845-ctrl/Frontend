import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TaxService } from './company-tax.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const JURISDICTION = {
  codigo_pais: 'NI',
  nombre: 'Nicaragua',
  pais_iso: 'NI',
  moneda: 'C$',
  moneda_iso: 'NIO',
  tasa_iva: 15,
  tasa_ir: 30,
  activa: true,
};
const RATE = { codigo: 'IVA15', nombre: 'IVA 15%', tasa: 15, exenta: false, activa: true };
const DECLARATION = {
  id: 'decl-1',
  jurisdiccion: 'NI',
  tipo: 'iva',
  periodo_inicio: '2026-11-01',
  periodo_fin: '2026-11-30',
  base_gravada_cents: 100000,
  iva_debitado_cents: 15000,
  iva_credito_cents: 5000,
  iva_a_pagar_cents: 10000,
  ir_a_pagar_cents: 2000,
  cuota_cents: 12000,
  estado: 'generada',
  generada_en: '2026-12-01T00:00:00.000Z',
  presentada_en: '',
};

describe('TaxService', () => {
  let service: TaxService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TaxService);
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

  it('debe listar y actualizar jurisdicciones y tasas', () => {
    build();

    service.listJurisdictions().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/jurisdicciones`).flush([JURISDICTION]);

    service
      .updateJurisdiction('NI', { name: 'Nicaragua', active: true, vatRate: 15, incomeTaxRate: 30 })
      .subscribe();
    const update = httpMock.expectOne(`${BASE}/finanzas/jurisdicciones/NI`);
    expect(update.request.method).toBe('PATCH');
    expect(update.request.body).toMatchObject({ tasa_iva_por_mil: 150 });
    update.flush(JURISDICTION);

    service.listRates('NI').subscribe();
    httpMock.expectOne(`${BASE}/finanzas/jurisdicciones/NI/tasas`).flush([RATE]);

    service
      .saveRates('NI', [{ code: 'IVA15', name: 'IVA 15%', rate: 15, exempt: false, active: true }])
      .subscribe();
    const save = httpMock.expectOne(`${BASE}/finanzas/jurisdicciones/NI/tasas`);
    expect(save.request.method).toBe('PUT');
    save.flush([RATE]);
  });

  it('debe listar, generar, presentar y pagar declaraciones', () => {
    build();

    service.listDeclarations().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/declaraciones`).flush([DECLARATION]);

    service.generateDeclarations().subscribe();
    const generate = httpMock.expectOne(`${BASE}/finanzas/declaraciones/generar`);
    expect(generate.request.method).toBe('POST');
    generate.flush([DECLARATION]);

    service.presentDeclaration('decl-1').subscribe();
    httpMock.expectOne(`${BASE}/finanzas/declaraciones/decl-1/presentar`).flush(DECLARATION);

    service.payDeclaration('decl-1').subscribe();
    httpMock.expectOne(`${BASE}/finanzas/declaraciones/decl-1/pagar`).flush(DECLARATION);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listJurisdictions().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/jurisdicciones`).flush('boom', boom);

    service
      .updateJurisdiction('NI', { name: 'X', active: true, vatRate: 0, incomeTaxRate: 0 })
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/jurisdicciones/NI`).flush({ codigo_pais: 'NI' });

    service.listRates('NI').subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/jurisdicciones/NI/tasas`).flush('boom', boom);

    service.listDeclarations().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/declaraciones`).flush('boom', boom);

    service
      .presentDeclaration('x')
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/declaraciones/x/presentar`).flush({ id: 'x' });

    expect(errors).toEqual([
      'No se pudieron cargar las jurisdicciones.',
      'No se pudo interpretar la jurisdicción.',
      'No se pudieron cargar las tasas.',
      'No se pudieron cargar las declaraciones.',
      'No se pudo interpretar la declaración.',
    ]);
  });
});
