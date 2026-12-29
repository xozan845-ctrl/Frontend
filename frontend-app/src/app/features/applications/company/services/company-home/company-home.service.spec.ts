import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { CompanyHomeService } from './company-home.service';
import { environment } from '../../../../../../environments/environment';
import { FINANCE_REPOSITORY } from '@domains/finance/public-api';
import { BANKS_REPOSITORY } from '@domains/banks/public-api';
import { EXPENSES_REPOSITORY } from '@domains/expenses/public-api';
import { PURCHASES_REPOSITORY } from '@domains/purchases/public-api';
import { PAYABLES_REPOSITORY } from '@domains/payables/public-api';

const BASE = 'https://api.test';

describe('CompanyHomeService', () => {
  let service: CompanyHomeService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CompanyHomeService,
        { provide: FINANCE_REPOSITORY, useValue: { listCashMovements: () => of([]) } },
        { provide: BANKS_REPOSITORY, useValue: { listAccounts: () => of([]) } },
        { provide: EXPENSES_REPOSITORY, useValue: { listExpenses: () => of([]) } },
        { provide: PURCHASES_REPOSITORY, useValue: { listPurchases: () => of([]) } },
        { provide: PAYABLES_REPOSITORY, useValue: { listPayables: () => of([]) } },
      ],
    });
    service = TestBed.inject(CompanyHomeService);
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

  it('debe pedir el resumen comercial y operativo con el periodo', () => {
    build();
    const commercial: unknown[] = [];
    service.getCommercial('7d').subscribe((data) => commercial.push(data));
    const commercialReq = httpMock.expectOne(
      (req) => req.url === `${BASE}/analytics/empresa/inicio`,
    );
    expect(commercialReq.request.params.get('desde')).toBeTruthy();
    expect(commercialReq.request.params.get('hasta')).toBeTruthy();
    commercialReq.flush({
      data: { comercial: { totales: { ventas_cents: 1000 } }, clientes: { retencion: {} } },
    });

    service.getOrders('month').subscribe();
    const ordersReq = httpMock.expectOne((req) => req.url === `${BASE}/orders/empresa/resumen`);
    expect(ordersReq.request.params.get('formato')).toBe('inicio');
    ordersReq.flush({ data: { totales: { pedidos: 1, ventas_cobradas_cents: 1000 } } });
    expect(commercial.length).toBe(1);
  });

  it('debe componer finanzas, inventario, logística y equipo', () => {
    build();
    service.getFinance().subscribe();
    service.getInventory().subscribe();
    const invReq = httpMock.expectOne(`${BASE}/admin/inventario`);
    invReq.flush({ data: [{ sku: 'A', nombre: 'A', disponible: 1 }] });

    service.getLogistics().subscribe();
    const logReq = httpMock.expectOne(`${BASE}/empresarios/me/envios`);
    logReq.flush({ data: [{ estado: 'enviada' }] });

    service.getTeam().subscribe();
    const storesReq = httpMock.expectOne(`${BASE}/empresarios/me/tiendas`);
    storesReq.flush({ data: [{ id: 't-1' }] });
    const settlementsReq = httpMock.expectOne(`${BASE}/empresarios/me/liquidaciones`);
    settlementsReq.flush({ data: [] });
  });

  it('debe traducir errores HTTP de cada sección', () => {
    build();
    const errors: string[] = [];
    const boom = { status: 500, statusText: 'Server Error' };
    service.getCommercial('month').subscribe({ error: (e: Error) => errors.push(e.message) });
    httpMock.expectOne((req) => req.url === `${BASE}/analytics/empresa/inicio`).flush('boom', boom);
    service.getOrders('month').subscribe({ error: (e: Error) => errors.push(e.message) });
    httpMock.expectOne((req) => req.url === `${BASE}/orders/empresa/resumen`).flush('boom', boom);
    service.getInventory().subscribe({ error: (e: Error) => errors.push(e.message) });
    httpMock.expectOne(`${BASE}/admin/inventario`).flush('boom', boom);
    service.getLogistics().subscribe({ error: (e: Error) => errors.push(e.message) });
    httpMock.expectOne(`${BASE}/empresarios/me/envios`).flush('boom', boom);
    expect(errors).toEqual([
      'No se pudo cargar el resumen comercial.',
      'No se pudo cargar el resumen de pedidos.',
      'No se pudo cargar el inventario.',
      'No se pudo cargar la logística.',
    ]);
  });

  it('debe traducir errores del equipo', () => {
    build();
    const errorsStores: string[] = [];
    service.getTeam().subscribe({ error: (e: Error) => errorsStores.push(e.message) });
    const storesReq = httpMock.expectOne(`${BASE}/empresarios/me/tiendas`);
    const settlementsReq = httpMock.expectOne(`${BASE}/empresarios/me/liquidaciones`);
    settlementsReq.flush({ data: [] });
    storesReq.flush('boom', { status: 500, statusText: 'Server Error' });
    expect(errorsStores).toEqual(['No se pudieron cargar las tiendas.']);

    const errorsSettlements: string[] = [];
    service.getTeam().subscribe({ error: (e: Error) => errorsSettlements.push(e.message) });
    const storesReq2 = httpMock.expectOne(`${BASE}/empresarios/me/tiendas`);
    const settlementsReq2 = httpMock.expectOne(`${BASE}/empresarios/me/liquidaciones`);
    storesReq2.flush({ data: [] });
    settlementsReq2.flush('boom', { status: 500, statusText: 'Server Error' });
    expect(errorsSettlements).toEqual(['No se pudieron cargar las liquidaciones.']);
  });

  it('debe traducir el error del resumen financiero', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CompanyHomeService,
        {
          provide: FINANCE_REPOSITORY,
          useValue: { listCashMovements: () => throwError(() => new Error('sin caja')) },
        },
        { provide: BANKS_REPOSITORY, useValue: { listAccounts: () => of([]) } },
        { provide: EXPENSES_REPOSITORY, useValue: { listExpenses: () => of([]) } },
        { provide: PURCHASES_REPOSITORY, useValue: { listPurchases: () => of([]) } },
        { provide: PAYABLES_REPOSITORY, useValue: { listPayables: () => of([]) } },
      ],
    });
    service = TestBed.inject(CompanyHomeService);
    httpMock = TestBed.inject(HttpTestingController);
    const errors: string[] = [];
    service.getFinance().subscribe({ error: (e: Error) => errors.push(e.message) });
    expect(errors).toEqual(['sin caja']);
  });
});
