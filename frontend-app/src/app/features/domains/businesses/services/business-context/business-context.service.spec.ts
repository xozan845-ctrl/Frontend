import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BusinessContextService } from './business-context.service';
import { environment } from '../../../../../../environments/environment';
import retail from '../../adapters/business-manifest/fixtures/retail.fixture.json';

describe('BusinessContextService', () => {
  it('usa contexto de empresa y negocio separados para lista, manifiesto y alta adicional', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessContextService],
    });
    const http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(BusinessContextService);
    const company = retail.empresa_id;
    const business = retail.negocio_id;
    const row = {
      id: business,
      empresa_id: company,
      codigo: 'principal',
      nombre: 'Principal',
      vertical_id: retail.vertical_id,
      pack_codigo: retail.pack.codigo,
      pack_version: 1,
      estado: 'activo',
      es_predeterminado: true,
    };
    const base = `${environment.apiUrl}${environment.apiConfig.endpoints.companies}/${company}/negocios`;
    const list = vi.fn();
    service.loadAvailableBusinesses().subscribe(list);
    http
      .expectOne(`${environment.apiUrl}${environment.apiConfig.endpoints.auth}/negocios`)
      .flush({ data: [row] });
    expect(list.mock.calls[0][0][0].companyId).toBe(company);
    service.loadCompanyBusinesses(company).subscribe(list);
    http.expectOne(base).flush({ data: [row] });
    const manifest = vi.fn();
    service.loadManifest(company, business).subscribe(manifest);
    http.expectOne(`${base}/${business}/features`).flush({ data: retail });
    expect(manifest.mock.calls[0][0].businessId).toBe(business);
    service
      .createBusiness(company, {
        code: 'principal',
        name: 'Principal',
        verticalId: 'retail',
        packCode: 'pack_retail',
        packVersion: 1,
      })
      .subscribe();
    const create = http.expectOne(base);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      codigo: 'principal',
      nombre: 'Principal',
      vertical_id: 'retail',
      pack_codigo: 'pack_retail',
      pack_version: 1,
    });
    create.flush({ data: row });
    http.verify();
  });
  it('traduce el rechazo HTTP sin exponer HttpErrorResponse al dominio', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessContextService],
    });
    const http = TestBed.inject(HttpTestingController);
    const error = vi.fn();
    TestBed.inject(BusinessContextService).loadAvailableBusinesses().subscribe({ error });
    http
      .expectOne(`${environment.apiUrl}${environment.apiConfig.endpoints.auth}/negocios`)
      .flush({}, { status: 403, statusText: 'Forbidden' });
    expect(error.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(error.mock.calls[0][0].message).toContain('permiso o alcance');
    http.verify();
  });
  it('debe pedir una sesión reemitida cuando cambia el negocio activo', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessContextService],
    });
    const http = TestBed.inject(HttpTestingController);
    const businessId = '11111111-1111-4111-8111-111111111111';
    let selected: string | undefined;
    TestBed.inject(BusinessContextService)
      .selectBusiness('refresh', businessId)
      .subscribe((response) => (selected = response.user.businessId));
    const request = http.expectOne(
      `${environment.apiUrl}${environment.apiConfig.endpoints.auth}/negocio-activo`,
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ refresh_token: 'refresh', negocio_id: businessId });
    request.flush({
      data: {
        access_token: 'next',
        refresh_token: 'rotated',
        usuario: {
          id: 'u',
          correo: 'test@example.invalid',
          rol: 'empresario',
          tenant_id: 'company',
          negocio_id: businessId,
        },
      },
    });
    expect(selected).toBe(businessId);
    http.verify();
  });
});
