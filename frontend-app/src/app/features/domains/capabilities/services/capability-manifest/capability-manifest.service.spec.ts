import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { CapabilityManifestService } from './capability-manifest.service';
import { environment } from '../../../../../../environments/environment';

describe('CapabilityManifestService', () => {
  let service: CapabilityManifestService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CapabilityManifestService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    httpMock.verify();
  });

  it('carga el manifiesto de la empresa', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let companyId: string | undefined;

    service.get('e-1').subscribe((manifest) => (companyId = manifest?.companyId));

    const request = httpMock.expectOne('https://api.test/empresas/e-1/features');
    expect(request.request.method).toBe('GET');
    request.flush({
      data: {
        empresa_id: 'e-1',
        vertical_id: 'retail',
        capacidades: [],
        modelos: [],
        features: ['catalogo.items'],
      },
    });

    await vi.waitFor(() => expect(companyId).toBe('e-1'));
  });

  it('carga el manifiesto del negocio activo', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    service.get('e-1', 'n-1').subscribe();

    const request = httpMock.expectOne('https://api.test/empresas/e-1/negocios/n-1/features');
    expect(request.request.method).toBe('GET');
    request.flush({ data: { empresa_id: 'e-1', negocio_id: 'n-1', features: [] } });
  });

  it('usa el fixture en modo mock', async () => {
    environment.apiConfig.dataSource = 'mock';
    build();

    const manifest = await firstValueFrom(service.get('e-1', 'n-1'));

    expect(manifest?.features.length).toBeGreaterThan(0);
    httpMock.expectNone(() => true);
  });
});
