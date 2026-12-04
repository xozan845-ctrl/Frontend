import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CapabilityResourceService } from './capability-resource.service';
import { environment } from '../../../../../../environments/environment';
import { AuthStore } from '@domains/session/public-api';

describe('CapabilityResourceService', () => {
  let service: CapabilityResourceService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthStore,
          useValue: { user: () => ({ tenantId: 'e-1', negocioId: 'n-1' }) },
        },
      ],
    });
    service = TestBed.inject(CapabilityResourceService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    httpMock.verify();
  });

  it('lista arrays planos y envelopes con items', () => {
    environment.apiUrl = 'https://api.test';
    build();

    let first = 0;
    let second = 0;
    service.list('/mesas').subscribe((rows) => (first = rows.length));
    httpMock.expectOne('https://api.test/mesas').flush({ data: [{ id: 'm-1' }] });

    service.list('/contratos').subscribe((rows) => (second = rows.length));
    httpMock
      .expectOne('https://api.test/contratos')
      .flush({ data: { items: [{ id: 'c-1' }, { id: 'c-2' }] } });

    expect(first).toBe(1);
    expect(second).toBe(2);
  });

  it('añade empresa y negocio al alta', () => {
    environment.apiUrl = 'https://api.test';
    build();

    service.create('/mesas', { codigo: 'M1' }).subscribe();

    const request = httpMock.expectOne('https://api.test/mesas');
    expect(request.request.body).toEqual({
      codigo: 'M1',
      empresa_id: 'e-1',
      negocio_id: 'n-1',
    });
    request.flush({ data: { id: 'm-1' } });
  });

  it('resuelve {empresaId} y ejecuta acciones', () => {
    environment.apiUrl = 'https://api.test';
    build();

    service.action('PATCH', '/scheduling/citas/m-1/cancelar', {}).subscribe();
    httpMock.expectOne('https://api.test/scheduling/citas/m-1/cancelar').flush({});

    service.options('/empresas/{empresaId}/partes').subscribe();
    httpMock
      .expectOne('https://api.test/empresas/e-1/partes')
      .flush({ data: [{ id: 'p-1', nombre: 'Ana' }] });
  });
});
