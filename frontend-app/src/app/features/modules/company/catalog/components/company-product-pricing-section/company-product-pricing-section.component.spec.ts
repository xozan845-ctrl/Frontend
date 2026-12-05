import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanyProductPricingSectionComponent from './company-product-pricing-section.component';
import type {
  CompanyCatalogRow,
  CompanyScale,
  CompanyTariff,
} from '@domains/company-catalog/public-api';

const PRODUCT: CompanyCatalogRow = {
  id: 'prod-1',
  kind: 'producto',
  code: 'SKU-1',
  name: 'Producto demo',
  description: '',
  category: '',
  brand: '',
  barcode: '',
  price: 2000,
  cost: 1000,
  margin: 50,
  stock: 10,
  minStock: 0,
  maxStock: null,
  durationMinutes: null,
  status: 'activo',
  unit: 'Unidad (u)',
  allowFractions: false,
  purchaseUnit: 'Igual que la de venta',
  contentAmount: 0,
  contentUnit: 'Sin contenido',
  priceType: 'fijo',
  costType: 'fijo',
  warrantyMonths: null,
  isRawMaterial: false,
  location: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const TARIFF: CompanyTariff = {
  id: 't-1',
  companyId: 'e-1',
  itemId: 'prod-1',
  from: '2026-12-20',
  to: '2026-12-31',
  priceCents: 25000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const SCALE: CompanyScale = {
  id: 's-1',
  companyId: 'e-1',
  itemId: 'prod-1',
  fromQuantity: 10,
  toQuantity: 20,
  priceCents: 150000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyProductPricingSectionComponent', () => {
  let fixture: ComponentFixture<CompanyProductPricingSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyProductPricingSectionComponent] });
    fixture = TestBed.createComponent(CompanyProductPricingSectionComponent);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.componentRef.setInput('selectedItemId', 'prod-1');
    fixture.componentRef.setInput('tariffs', [TARIFF]);
    fixture.componentRef.setInput('scales', [SCALE]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar tarifas y escalas del producto seleccionado', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="tariff-row"]')).toHaveLength(1);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="scale-row"]')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('2026-12-20');
    expect(fixture.nativeElement.textContent).toContain('C$250.00');
    expect(fixture.nativeElement.textContent).toContain('C$1,500.00');
  });

  it('debe emitir selección y creación', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const selected: string[] = [];
    let tariffs = 0;
    let scales = 0;

    component.selectItem.subscribe((value) => selected.push(value));
    component.createTariff.subscribe(() => (tariffs += 1));
    component.createScale.subscribe(() => (scales += 1));

    const select = fixture.nativeElement.querySelector(
      '[data-testid="product-pricing-item"]',
    ) as HTMLSelectElement;
    select.value = 'prod-1';
    select.dispatchEvent(new Event('change'));
    fixture.nativeElement.querySelector('[data-testid="new-tariff"]').click();
    fixture.nativeElement.querySelector('[data-testid="new-scale"]').click();

    expect(selected).toEqual(['prod-1']);
    expect(tariffs).toBe(1);
    expect(scales).toBe(1);
  });
});
