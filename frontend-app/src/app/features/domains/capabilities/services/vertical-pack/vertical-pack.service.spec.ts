import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { VerticalPackService } from './vertical-pack.service';
import { environment } from '../../../../../../environments/environment';

describe('VerticalPackService', () => {
  let service: VerticalPackService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VerticalPackService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    httpMock.verify();
  });

  it('lista verticales', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let codes: string[] = [];

    service.listVerticals().subscribe((verticals) => (codes = verticals.map((v) => v.code)));

    httpMock
      .expectOne('https://api.test/packs/verticales')
      .flush({ data: [{ codigo: 'retail', nombre: 'Retail', modelo_operacion: 'comercio' }] });

    await vi.waitFor(() => expect(codes).toEqual(['retail']));
  });

  it('lista packs filtrados por vertical', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    service.listPacks('belleza').subscribe();

    const request = httpMock.expectOne('https://api.test/packs?vertical_id=belleza');
    expect(request.request.method).toBe('GET');
    request.flush({ data: [] });
  });

  it('obtiene un pack versionado', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let version: number | undefined;

    service.getPack('pack_retail', 1).subscribe((pack) => (version = pack?.version));

    httpMock
      .expectOne('https://api.test/packs/pack_retail/1')
      .flush({ data: { codigo: 'pack_retail', version: 1 } });

    await vi.waitFor(() => expect(version).toBe(1));
  });

  it('lista regiones de un pack', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    service.listPackRegions('pack_retail', 1).subscribe();

    httpMock
      .expectOne('https://api.test/packs/pack_retail/1/regiones')
      .flush({ data: [{ codigo: 'NI', nombre: 'Nicaragua' }] });
  });

  it('usa fixtures en modo mock', async () => {
    environment.apiConfig.dataSource = 'mock';
    build();

    const verticals = await firstValueFrom(service.listVerticals());

    expect(verticals.length).toBeGreaterThan(0);
    httpMock.expectNone(() => true);
  });
});
