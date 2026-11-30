import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BusinessCatalogService } from './business-catalog.service';
import { environment } from '../../../../../../environments/environment';
describe('BusinessCatalogService', () => {
  it('consulta verticales y packs versionados usando los contratos HTTP publicados', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessCatalogService],
    });
    const service = TestBed.inject(BusinessCatalogService);
    const http = TestBed.inject(HttpTestingController);
    const base = `${environment.apiUrl}${environment.apiConfig.endpoints.packs}`;
    const verticals = vi.fn();
    service.loadVerticals().subscribe(verticals);
    http
      .expectOne(`${base}/verticales`)
      .flush({ data: [{ codigo: 'retail', nombre: 'Retail', activo: true }] });
    expect(verticals.mock.calls[0][0][0].code).toBe('retail');
    const pack = {
      codigo: 'pack_retail',
      nombre: 'Retail',
      version: 2,
      vertical_codigo: 'retail',
      regiones: [{ codigo: 'NI' }],
      config: {},
    };
    service.loadPacks('retail').subscribe();
    const list = http.expectOne(`${base}?vertical_id=retail`);
    list.flush({ data: [pack] });
    const detail = vi.fn();
    service.loadPack('pack_retail', 2).subscribe(detail);
    http.expectOne(`${base}/pack_retail/2`).flush({ data: pack });
    expect(detail.mock.calls[0][0].version).toBe(2);
    http.verify();
  });
  it('rechaza contratos mal formados y permite propagar un mensaje de dominio', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessCatalogService],
    });
    const http = TestBed.inject(HttpTestingController);
    const error = vi.fn();
    TestBed.inject(BusinessCatalogService).loadVerticals().subscribe({ error });
    http
      .expectOne(`${environment.apiUrl}${environment.apiConfig.endpoints.packs}/verticales`)
      .flush({ data: [{ nombre: 'Sin código' }] });
    expect(error).toHaveBeenCalledOnce();
    http.verify();
  });
  it('debe crear empresa y negocio principal con una sola operación de alta', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessCatalogService],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(BusinessCatalogService)
      .createCompany({
        name: 'Empresa',
        slug: 'empresa',
        verticalId: 'retail',
        packCode: 'pack_retail',
        packVersion: 1,
        regionCode: 'NI',
      })
      .subscribe();
    const request = http.expectOne(
      `${environment.apiUrl}${environment.apiConfig.endpoints.companies}`,
    );
    expect(request.request.body).toEqual({
      nombre: 'Empresa',
      slug: 'empresa',
      vertical_id: 'retail',
      pack_codigo: 'pack_retail',
      pack_version: 1,
      region_tributaria: 'NI',
    });
    request.flush({ data: { id: '11111111-1111-4111-8111-111111111111' } });
    http.verify();
  });
});
