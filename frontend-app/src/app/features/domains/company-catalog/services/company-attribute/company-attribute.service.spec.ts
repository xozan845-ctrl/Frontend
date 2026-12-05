import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { CompanyAttributeService } from './company-attribute.service';
import { environment } from '../../../../../../environments/environment';
import { CATALOG_PRODUCT_REPOSITORY } from '../../../catalog/public-api';
import type { CatalogProduct, CatalogProductRepository } from '../../../catalog/public-api';
import type { CompanyAttributeSchemaFormValue } from '../../models/company-attribute.model';

const FORM: CompanyAttributeSchemaFormValue = {
  type: 'producto',
  category: 'Periféricos',
  fields: [{ key: 'color', label: 'Color', type: 'string', options: [], required: true }],
};

describe('CompanyAttributeService', () => {
  let service: CompanyAttributeService;
  let httpMock: HttpTestingController;
  let products: CatalogProductRepository;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    products = {
      list: vi.fn(),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(() => of({} as CatalogProduct)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CATALOG_PRODUCT_REPOSITORY, useValue: products },
      ],
    });
    service = TestBed.inject(CompanyAttributeService);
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

  it('debe listar y guardar esquemas', () => {
    build();

    service.listSchemas().subscribe();
    httpMock
      .expectOne('https://api.test/catalog/items/atributos/esquemas')
      .flush({ data: [{ id: 'a-1', categoria: 'General', tipo: 'producto' }] });

    service.saveSchema(FORM).subscribe();
    const save = httpMock.expectOne('https://api.test/catalog/items/atributos/esquemas');
    expect(save.request.method).toBe('POST');
    expect(save.request.body).toMatchObject({ tipo: 'producto', categoria: 'Periféricos' });
    save.flush({ data: { ok: true } });
  });

  it('debe guardar atributos del producto vía PATCH del catálogo', () => {
    build();
    let saved = false;

    service.saveProductAttributes('p-1', { color: 'Negro' }).subscribe(() => (saved = true));

    expect(products.update).toHaveBeenCalledWith('p-1', { attributes: { color: 'Negro' } });
    expect(saved).toBe(true);
  });

  it('debe traducir errores de esquema y atributos', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.listSchemas().subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/atributos/esquemas').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar los esquemas de atributos.');

    service.saveSchema(FORM).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/atributos/esquemas').flush('boom', boom);
    expect(error?.message).toBe('No se pudo guardar el esquema de atributos.');

    vi.mocked(products.update).mockReturnValueOnce(throwError(() => new Error('falló guardar')));
    service
      .saveProductAttributes('p-1', { color: 'Negro' })
      .subscribe({ error: (err: Error) => (error = err) });
    expect(error?.message).toBe('falló guardar');
  });
});
