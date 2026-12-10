import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BillingService } from './billing.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const INVOICE = {
  id: 'inv-1',
  serie: 'FAC',
  numero: '000001',
  estado: 'emitida',
  base_gravada_cents: 100000,
  iva_cents: 15000,
  total_cents: 115000,
  emitido_en: '2026-01-15T12:00:00.000Z',
  creado_en: '2026-01-15T12:00:00.000Z',
  datos_cliente: { razon_social: 'María López' },
};

describe('BillingService', () => {
  let service: BillingService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BillingService);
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

  it('debe listar y emitir comprobantes', () => {
    build();

    service.listInvoices().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/comprobantes`).flush([INVOICE]);

    service
      .emitInvoice({
        tipo: 'factura',
        orderId: 'o-1',
        clientPartId: null,
        businessName: 'María López',
        ruc: '',
      })
      .subscribe();
    const emit = httpMock.expectOne(`${BASE}/finanzas/comprobantes`);
    expect(emit.request.method).toBe('POST');
    expect(emit.request.body).toMatchObject({ orden_id: 'o-1', razon_social: 'María López' });
    emit.flush(INVOICE);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listInvoices().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/comprobantes`).flush('boom', boom);

    service
      .emitInvoice({
        tipo: 'factura',
        orderId: 'o-1',
        clientPartId: null,
        businessName: 'María López',
        ruc: '',
      })
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/comprobantes`).flush({ id: 'sin fecha' });

    expect(errors).toEqual([
      'No se pudieron cargar las facturas.',
      'No se pudo interpretar la factura.',
    ]);
  });

  it('debe descargar el PDF del comprobante', () => {
    build();
    const blob = new Blob(['pdf']);
    let result: Blob | undefined;

    service.downloadPdf('f-1').subscribe((response) => (result = response));

    const request = httpMock.expectOne(`${BASE}/finanzas/comprobantes/f-1/pdf`);
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(blob);
    expect(result).toBe(blob);
  });
});
