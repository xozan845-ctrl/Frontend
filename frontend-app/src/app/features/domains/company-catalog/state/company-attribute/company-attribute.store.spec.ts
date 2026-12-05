import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_ATTRIBUTE_REPOSITORY } from '../../repositories/company-attribute.repository';
import type { CompanyAttributeRepository } from '../../repositories/company-attribute.repository';
import type {
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
} from '../../models/company-attribute.model';
import { CompanyAttributeStore } from './company-attribute.store';
import type { CatalogProduct } from '../../../catalog/public-api';

const SCHEMA: CompanyAttributeSchema = {
  id: 'a-1',
  companyId: 'e-1',
  type: 'producto',
  category: 'Periféricos',
  version: 1,
  active: true,
  fields: [{ key: 'color', label: 'Color', type: 'string', options: [], required: true }],
};

const FORM: CompanyAttributeSchemaFormValue = {
  type: 'producto',
  category: 'Periféricos',
  fields: SCHEMA.fields,
};

const PRODUCT: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Teclado',
  description: '',
  category: 'Periféricos',
  basePrice: 100,
  stock: 10,
  status: 'disponible',
  operationalStatus: 'activo',
  cost: 50,
  brand: '',
  barcode: '',
  unit: 'Unidad (u)',
  allowFractions: false,
  purchaseUnit: 'Igual que la de venta',
  contentAmount: 0,
  contentUnit: 'Sin contenido',
  priceType: 'fijo',
  costType: 'fijo',
  minStock: 0,
  maxStock: null,
  warrantyMonths: null,
  isRawMaterial: false,
  location: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  attributes: { color: 'Negro' },
};

describe('CompanyAttributeStore', () => {
  let repo: CompanyAttributeRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      listSchemas: vi.fn(() => of([SCHEMA])),
      saveSchema: vi.fn(() => of({ ...SCHEMA, version: 2 })),
      saveProductAttributes: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyAttributeStore,
        { provide: COMPANY_ATTRIBUTE_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyAttributeStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar esquemas y seleccionar el producto con su esquema', async () => {
    const store = setup();
    store.loadSchemas();
    await vi.waitFor(() => expect(store.schemas()).toEqual([SCHEMA]));
    expect(store.schemaCount()).toBe(1);

    store.selectProduct(PRODUCT);
    expect(store.selectedProductId()).toBe('p-1');
    expect(store.selectedSchema()).toEqual(SCHEMA);
    expect(store.values()).toEqual({ color: 'Negro' });
  });

  it('debe guardar esquemas y valores', async () => {
    const store = setup();
    store.saveSchema(FORM);
    await vi.waitFor(() => expect(store.lastSchemaSaved()?.version).toBe(2));
    store.acknowledgeSchemaSaved();
    expect(store.lastSchemaSaved()).toBeNull();

    store.selectProduct(PRODUCT);
    store.setValue('color', 'Blanco');
    expect(store.values()).toEqual({ color: 'Blanco' });
    store.saveValues();
    await vi.waitFor(() => expect(store.valuesSaved()).toBe(true));
    expect(repo.saveProductAttributes).toHaveBeenCalledWith('p-1', { color: 'Blanco' });
    store.acknowledgeValuesSaved();
    expect(store.valuesSaved()).toBe(false);
  });

  it('debe validar esquemas y exigir producto para valores', () => {
    const store = setup();
    store.saveSchema({ ...FORM, category: '' });
    expect(store.error()).toBe('Indica la categoría del esquema.');

    store.selectProduct(PRODUCT);
    store.saveSchema({ ...FORM, fields: [] });
    expect(store.error()).toBe('Agrega al menos un atributo.');

    store.clearProduct();
    store.saveValues();
    expect(store.valuesError()).toBe('Selecciona un producto.');
  });

  it('debe reportar errores de esquemas y valores', async () => {
    const store = setup();
    vi.mocked(repo.listSchemas).mockReturnValueOnce(throwError(() => new Error('sin permiso')));
    store.loadSchemas();
    await vi.waitFor(() => expect(store.error()).toBe('sin permiso'));

    vi.mocked(repo.saveSchema).mockReturnValueOnce(throwError(() => new Error('falló esquema')));
    store.saveSchema(FORM);
    await vi.waitFor(() => expect(store.error()).toBe('falló esquema'));

    store.selectProduct(PRODUCT);
    vi.mocked(repo.saveProductAttributes).mockReturnValueOnce(
      throwError(() => new Error('falló valores')),
    );
    store.saveValues();
    await vi.waitFor(() => expect(store.valuesError()).toBe('falló valores'));
  });
});
