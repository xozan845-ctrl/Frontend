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

  it('debe renombrar un negocio', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: Business | undefined;

    service.rename('e-1', 'n-2', 'Nuevo nombre').subscribe((business) => (result = business));

    const request = httpMock.expectOne('https://api.test/empresas/e-1/negocios/n-2');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ nombre: 'Nuevo nombre' });
    request.flush({
      id: 'n-2',
      codigo: 'restaurante',
      nombre: 'Nuevo nombre',
      vertical_id: 'retail',
      estado: 'activo',
    });

    expect(result).toMatchObject({ id: 'n-2', name: 'Nuevo nombre' });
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

    const list = await firstValueFrom(service.listByCompany('e-1'));
    expect(list[0].id).toBe('negocio-demo');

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

    const renamed = await firstValueFrom(service.rename('e-1', 'n-1', 'Nuevo nombre'));
    expect(renamed.name).toBe('Nuevo nombre');
  });

  it('debe fallar sin apiUrl al crear o cambiar estado', async () => {
    environment.apiUrl = '';
    environment.apiConfig.dataSource = 'api';
    build();

    await expect(firstValueFrom(service.listByCompany('e-1'))).rejects.toThrow(
      'apiUrl no configurado',
    );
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
    await expect(firstValueFrom(service.rename('e-1', 'n-1', 'Nuevo'))).rejects.toThrow(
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

    const renamed = firstValueFrom(service.rename('e-1', 'n-1', 'Nuevo'));
    httpMock.expectOne('https://api.test/empresas/e-1/negocios/n-1').flush({});
    await expect(renamed).rejects.toThrow('No se pudo interpretar el negocio actualizado.');
  });

  it('debe marcar el alta rechazada por suscripción requerida', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const created = firstValueFrom(
      service.create('e-1', {
        code: 'segundo',
        name: 'Segundo negocio',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    httpMock.expectOne('https://api.test/empresas/e-1/negocios').flush(
      {
        codigo: 'SUSCRIPCION_REQUERIDA',
        mensaje: 'Para operar más de un negocio se requiere la suscripción mensual.',
      },
      { status: 402, statusText: 'Payment Required' },
    );

    await expect(created).rejects.toMatchObject({
      message: 'Para operar más de un negocio se requiere la suscripción mensual.',
      requiresPlan: true,
    });
  });

  it('debe traducir los errores de alta y estado', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const listed = firstValueFrom(service.listByCompany('e-1'));
    httpMock
      .expectOne('https://api.test/empresas/e-1/negocios')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await expect(listed).rejects.toThrow('No se pudieron cargar los negocios');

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

    const renamed = firstValueFrom(service.rename('e-1', 'n-1', 'Nuevo'));
    httpMock
      .expectOne('https://api.test/empresas/e-1/negocios/n-1')
      .flush({}, { status: 500, statusText: 'Server Error' });
    await expect(renamed).rejects.toThrow('No se pudo renombrar el negocio');
  });
});
