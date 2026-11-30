import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideBusinessRepositories } from './business-context.functions';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import { BUSINESS_CATALOG_REPOSITORY } from '../../repositories/business-catalog.repository';
import { environment } from '../../../../../../environments/environment';
import type { Observable } from 'rxjs';

describe('business repository providers', () => {
  it('delega consultas y mutaciones al proveedor lazy manteniendo las rutas y errores de cada puerto', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ...provideBusinessRepositories(),
      ],
    });
    const repo = TestBed.inject(BUSINESS_REPOSITORY),
      catalog = TestBed.inject(BUSINESS_CATALOG_REPOSITORY),
      http = TestBed.inject(HttpTestingController);
    const company = '11111111-1111-4111-8111-111111111111',
      business = '22222222-2222-4222-8222-222222222222';
    const companyUrl = `${environment.apiUrl}${environment.apiConfig.endpoints.companies}`;
    const packsUrl = `${environment.apiUrl}${environment.apiConfig.endpoints.packs}`;
    const cases = [
      {
        call: () => repo.loadCompanyBusinesses(company),
        url: `${companyUrl}/${company}/negocios`,
        method: 'GET',
      },
      {
        call: () => repo.loadManifest(company, business),
        url: `${companyUrl}/${company}/negocios/${business}/features`,
        method: 'GET',
      },
      {
        call: () => repo.selectBusiness('refresh', business),
        url: `${environment.apiUrl}${environment.apiConfig.endpoints.auth}/negocio-activo`,
        method: 'POST',
      },
      {
        call: () =>
          repo.createBusiness(company, {
            code: 'nuevo',
            name: 'Nuevo',
            verticalId: 'retail',
            packCode: 'pack_retail',
            packVersion: 1,
          }),
        url: `${companyUrl}/${company}/negocios`,
        method: 'POST',
      },
      {
        call: () => catalog.loadPacks('retail'),
        url: `${packsUrl}?vertical_id=retail`,
        method: 'GET',
      },
      {
        call: () => catalog.loadPack('pack_retail', 1),
        url: `${packsUrl}/pack_retail/1`,
        method: 'GET',
      },
      {
        call: () =>
          catalog.createCompany({
            name: 'Nueva',
            slug: 'nueva',
            verticalId: 'retail',
            packCode: 'pack_retail',
            packVersion: 1,
            regionCode: 'NI',
          }),
        url: companyUrl,
        method: 'POST',
      },
    ];
    for (const entry of cases) {
      const error = vi.fn();
      const source: Observable<unknown> = entry.call();
      source.subscribe({ error });
      const request = await vi.waitFor(() => http.expectOne(entry.url));
      expect(request.request.method).toBe(entry.method);
      request.flush({ mensaje: 'Denegado' }, { status: 403, statusText: 'Forbidden' });
      expect(error.mock.calls[0][0].message).toBe('Denegado');
    }
    http.verify();
  });
  it('resuelve la infraestructura solo al suscribirse y conserva el puerto HTTP', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ...provideBusinessRepositories(),
      ],
    });
    const repository = TestBed.inject(BUSINESS_REPOSITORY);
    const catalog = TestBed.inject(BUSINESS_CATALOG_REPOSITORY);
    const http = TestBed.inject(HttpTestingController);
    const list = vi.fn();
    repository.loadAvailableBusinesses().subscribe(list);
    const request = await vi.waitFor(() =>
      http.expectOne(`${environment.apiUrl}${environment.apiConfig.endpoints.auth}/negocios`),
    );
    request.flush({ data: [] });
    expect(list).toHaveBeenCalledWith([]);
    const verticals = vi.fn();
    catalog.loadVerticals().subscribe(verticals);
    const packs = await vi.waitFor(() =>
      http.expectOne(`${environment.apiUrl}${environment.apiConfig.endpoints.packs}/verticales`),
    );
    packs.flush({ data: [] });
    expect(verticals).toHaveBeenCalledWith([]);
    http.verify();
  });
});
