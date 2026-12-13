import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { CompanyBusinessesService } from './company-businesses.service';
import { environment } from '../../../../../../environments/environment';
import type { Business } from '../../models/business.model';

describe('CompanyBusinessesService', () => {
  let service: CompanyBusinessesService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CompanyBusinessesService],
    });
    service = TestBed.inject(CompanyBusinessesService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    httpMock.verify();
  });

  it('debe crear un negocio con el contrato del backend', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: Business | undefined;

    service
      .create('e-1', {
        code: 'restaurante',
        name: 'Restaurante',
        verticalId: 'retail',
        packCode: 'pack_retail_restaurante',
        packVersion: 1,
      })
      .subscribe((business) => (result = business));

    const request = httpMock.expectOne('https://api.test/empresas/e-1/negocios');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      codigo: 'restaurante',
      nombre: 'Restaurante',
      vertical_id: 'retail',
      pack_codigo: 'pack_retail_restaurante',
      pack_version: 1,
    });
    request.flush({
      id: 'n-2',
      codigo: 'restaurante',
      nombre: 'Restaurante',
      vertical_id: 'retail',
      pack_codigo: 'pack_retail_restaurante',
      pack_version: 1,
      estado: 'activo',
    });

    expect(result).toMatchObject({ id: 'n-2', code: 'restaurante' });
  });

  it('debe cambiar el estado de un negocio', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: Business | undefined;

    service.changeStatus('e-1', 'n-2', 'archivado').subscribe((business) => (result = business));

    const request = httpMock.expectOne('https://api.test/empresas/e-1/negocios/n-2/estado');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ estado: 'archivado' });
    request.flush({
      id: 'n-2',
      codigo: 'restaurante',
      nombre: 'Restaurante',
      vertical_id: 'retail',
      estado: 'inactivo',
      archivado_en: '2026-12-13T12:00:00.000Z',
    });

    expect(result).toMatchObject({
      id: 'n-2',
      status: 'inactivo',
      archivedAt: '2026-12-13T12:00:00.000Z',
    });
  });

  it('debe usar datos mock para crear y cambiar estado', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'mock';
    build();

    const created = await firstValueFrom(
      service.create('e-1', {
        code: 'nuevo',
        name: 'Nuevo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    expect(created.id).toBe('negocio-nuevo');

    const changed = await firstValueFrom(service.changeStatus('e-1', 'n-1', 'archivado'));
    expect(changed.status).toBe('archivado');
  });

  it('debe fallar sin apiUrl al crear o cambiar estado', async () => {
    environment.apiUrl = '';
    environment.apiConfig.dataSource = 'api';
    build();

    await expect(
      firstValueFrom(
        service.create('e-1', {
          code: 'nuevo',
          name: 'Nuevo',
          verticalId: 'retail',
          packCode: 'pack_retail_ecommerce',
          packVersion: 1,
        }),
      ),
    ).rejects.toThrow('apiUrl no configurado');
    await expect(firstValueFrom(service.changeStatus('e-1', 'n-1', 'activo'))).rejects.toThrow(
      'apiUrl no configurado',
    );
  });

  it('debe rechazar respuestas inválidas al crear o cambiar estado', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const created = firstValueFrom(
      service.create('e-1', {
        code: 'nuevo',
        name: 'Nuevo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    httpMock.expectOne('https://api.test/empresas/e-1/negocios').flush({});
    await expect(created).rejects.toThrow('No se pudo interpretar el negocio creado.');

    const changed = firstValueFrom(service.changeStatus('e-1', 'n-1', 'activo'));
    httpMock.expectOne('https://api.test/empresas/e-1/negocios/n-1/estado').flush({});
    await expect(changed).rejects.toThrow('No se pudo interpretar el negocio actualizado.');
  });

  it('debe traducir los errores de alta y estado', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const created = firstValueFrom(
      service.create('e-1', {
        code: 'nuevo',
        name: 'Nuevo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    httpMock
      .expectOne('https://api.test/empresas/e-1/negocios')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await expect(created).rejects.toThrow('No se pudo crear el negocio');

    const changed = firstValueFrom(service.changeStatus('e-1', 'n-1', 'activo'));
    httpMock
      .expectOne('https://api.test/empresas/e-1/negocios/n-1/estado')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await expect(changed).rejects.toThrow('No se pudo actualizar el negocio');
  });
});
