import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanyAttributesSectionComponent from './company-attributes-section.component';
import type {
  CompanyAttributeSchema,
  CompanyAttributeValues,
} from '@domains/company-catalog/public-api';
import type { CatalogProduct } from '@domains/catalog/public-api';

const SCHEMA: CompanyAttributeSchema = {
  id: 'a-1',
  companyId: 'e-1',
  type: 'producto',
  category: 'Periféricos',
  version: 1,
  active: true,
  fields: [
    { key: 'color', label: 'Color', type: 'string', options: [], required: true },
    { key: 'inalambrico', label: 'Inalámbrico', type: 'boolean', options: [], required: false },
  ],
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
  attributes: { color: 'Negro', inalambrico: true },
};

const VALUES: CompanyAttributeValues = { color: 'Negro', inalambrico: true };

describe('CompanyAttributesSectionComponent', () => {
  let fixture: ComponentFixture<CompanyAttributesSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyAttributesSectionComponent] });
    fixture = TestBed.createComponent(CompanyAttributesSectionComponent);
    fixture.componentRef.setInput('schemas', [SCHEMA]);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.componentRef.setInput('selectedProductId', 'p-1');
    fixture.componentRef.setInput('selectedSchema', SCHEMA);
    fixture.componentRef.setInput('values', VALUES);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar el esquema y los campos del producto', () => {
    const fixture = setup();

    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="attribute-schema-row"]'),
    ).toHaveLength(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="attribute-field-color"]'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('[data-testid="attribute-field-inalambrico"]'),
    ).toBeTruthy();
  });

  it('debe emitir selección, cambios y guardado', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const selected: string[] = [];
    const changes: Array<{ key: string; value: string | number | boolean }> = [];
    let saved = 0;

    component.selectProduct.subscribe((value) => selected.push(value));
    component.valueChange.subscribe((value) => changes.push(value));
    component.saveValues.subscribe(() => (saved += 1));

    const select = fixture.nativeElement.querySelector(
      '[data-testid="attribute-product"]',
    ) as HTMLSelectElement;
    select.value = 'p-1';
    select.dispatchEvent(new Event('change'));

    const color = fixture.nativeElement.querySelector(
      '[data-testid="attribute-field-color"]',
    ) as HTMLInputElement;
    color.value = 'Blanco';
    color.dispatchEvent(new Event('input'));

    fixture.nativeElement.querySelector('[data-testid="save-attributes"]').click();

    expect(selected).toEqual(['p-1']);
    expect(changes).toEqual([{ key: 'color', value: 'Blanco' }]);
    expect(saved).toBe(1);
  });
});
