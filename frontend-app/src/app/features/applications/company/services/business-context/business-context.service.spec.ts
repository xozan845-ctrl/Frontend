import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { BusinessContextService } from './business-context.service';
import { environment } from '../../../../../../environments/environment';
import type { AuthResponse } from '@domains/session/public-api';
import type { Business } from '../../models/business.model';

describe('BusinessContextService', () => {
  let service: BusinessContextService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BusinessContextService],
    });
    service = TestBed.inject(BusinessContextService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    httpMock.verify();
  });

  it('debe listar los negocios desde /auth/negocios', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: Business[] | undefined;

    service.list().subscribe((businesses) => (result = businesses));
    const request = httpMock.expectOne('https://api.test/auth/negocios');
    expect(request.request.method).toBe('GET');
    request.flush({
      data: [
        {
          id: 'n-1',
          codigo: 'principal',
          nombre: 'Negocio principal',
          vertical_id: 'retail',
          pack_codigo: 'pack_retail_ecommerce',
          pack_version: 1,
          es_predeterminado: true,
        },
      ],
    });

    expect(result?.[0]).toMatchObject({ id: 'n-1', packCode: 'pack_retail_ecommerce' });
  });

  it('debe listar los negocios de la empresa con vertical y pack', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: Business[] | undefined;

    service.listByCompany('e-1').subscribe((businesses) => (result = businesses));
    const request = httpMock.expectOne('https://api.test/empresas/e-1/negocios');
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 'n-1',
        codigo: 'principal',
        nombre: 'Negocio principal',
        vertical_id: 'retail',
        vertical_nombre: 'Retail',
        pack_codigo: 'pack_retail_ecommerce',
        pack_version: 1,
        pack_nombre: 'Retail Ecommerce',
        es_predeterminado: true,
        estado: 'activo',
      },
    ]);

    expect(result?.[0]).toMatchObject({
      id: 'n-1',
      verticalName: 'Retail',
      packName: 'Retail Ecommerce',
      status: 'activo',
    });
  });

  it('debe cambiar el negocio activo y adaptar la sesión', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: AuthResponse | undefined;

    service.switch('n-1', 'refresh-1').subscribe((response) => (result = response));
    const request = httpMock.expectOne('https://api.test/auth/negocio-activo');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ negocio_id: 'n-1', refresh_token: 'refresh-1' });
    request.flush({
      data: {
        access_token: 'nuevo',
        refresh_token: 'refresh-2',
        usuario: {
          id: 'u-1',
          nombre: 'Ana',
          correo: 'ana@tienda.com',
          negocio_id: 'n-1',
        },
      },
    });

    expect(result?.user.negocioId).toBe('n-1');
    expect(result?.refreshToken).toBe('refresh-2');
  });

  it('debe usar datos mock y cambiar de negocio sin backend', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'mock';
    build();

    const businesses = await firstValueFrom(service.list());
    expect(businesses[0].id).toBe('negocio-demo');

    const companyBusinesses = await firstValueFrom(service.listByCompany('e-1'));
    expect(companyBusinesses[0].id).toBe('negocio-demo');

    const response = await firstValueFrom(service.switch('n-2', 'refresh-mock'));
    expect(response.user.negocioId).toBe('n-2');
  });

  it('debe fallar cuando no hay apiUrl configurada', async () => {
    environment.apiUrl = '';
    environment.apiConfig.dataSource = 'api';
    build();

    await expect(firstValueFrom(service.list())).rejects.toThrow('apiUrl no configurado');
    await expect(firstValueFrom(service.listByCompany('e-1'))).rejects.toThrow(
      'apiUrl no configurado',
    );
    await expect(firstValueFrom(service.switch('n-1', 'refresh-1'))).rejects.toThrow(
      'apiUrl no configurado',
    );
  });

  it('debe traducir los errores de listar y cambiar negocio', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const list = firstValueFrom(service.list());
    httpMock.expectOne('https://api.test/auth/negocios').flush('boom', {
      status: 500,
      statusText: 'Server Error',
    });
    await expect(list).rejects.toThrow('No se pudieron cargar los negocios');

    const companyList = firstValueFrom(service.listByCompany('e-1'));
    httpMock
      .expectOne('https://api.test/empresas/e-1/negocios')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await expect(companyList).rejects.toThrow('No se pudieron cargar los negocios');

    const switched = firstValueFrom(service.switch('n-1', 'refresh-1'));
    httpMock.expectOne('https://api.test/auth/negocio-activo').flush('boom', {
      status: 500,
      statusText: 'Server Error',
    });
    await expect(switched).rejects.toThrow('No se pudo cambiar de negocio');
  });
});
