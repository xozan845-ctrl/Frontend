import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyAnalyticsService } from './company-analytics.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';

describe('CompanyAnalyticsService', () => {
  let service: CompanyAnalyticsService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyAnalyticsService);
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

  it('debe cargar analítica, retención, liquidaciones y reportes', () => {
    build();

    service.getBusinessAnalytics().subscribe();
    httpMock
      .expectOne(`${BASE}/analytics/empresa`)
      .flush({ totales: {}, negocios: [], evolucion: [] });
    service.getRetention().subscribe();
    const retentionReq = httpMock.expectOne(
      (req) => req.url === `${BASE}/analytics/negocios/cohortes`,
    );
    expect(retentionReq.request.params.get('ambito')).toBe('empresa');
    retentionReq.flush({ totales: { retencion_mes_1_pct: 50, cohortes: 0 }, cohortes: [] });
    service.listSettlements().subscribe();
    httpMock.expectOne(`${BASE}/empresarios/me/liquidaciones`).flush([]);
    service.listBusinessReports().subscribe();
    httpMock.expectOne(`${BASE}/empresarios/me/reportes/negocios`).flush([]);
  });

  it('debe traducir errores', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];
    service
      .getBusinessAnalytics()
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/analytics/empresa`).flush('boom', boom);
    service.listSettlements().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/empresarios/me/liquidaciones`).flush('boom', boom);
    expect(errors).toEqual([
      'No se pudo cargar la analítica.',
      'No se pudieron cargar las liquidaciones.',
    ]);
  });
});
