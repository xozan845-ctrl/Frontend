import { TestBed } from '@angular/core/testing';
import { ComponentFixture } from '@angular/core/testing';
import CompanyPriceListsSectionComponent from './company-price-lists-section.component';
import type {
  CompanyCatalogRow,
  CompanyPriceItem,
  CompanyPriceList,
} from '@domains/company-catalog/public-api';

const LIST: CompanyPriceList = {
  id: 'l-1',
  companyId: 'e-1',
  code: 'mayorista',
  name: 'Mayorista',
  description: '',
  currency: 'NIO',
  segmentCode: 'mayorista',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PRICE: CompanyPriceItem = {
  id: 'p-1',
  companyId: 'e-1',
  listId: 'l-1',
  itemId: 'prod-1',
  fromQuantity: 1,
  toQuantity: 10,
  priceCents: 150000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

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

describe('CompanyPriceListsSectionComponent', () => {
  let fixture: ComponentFixture<CompanyPriceListsSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyPriceListsSectionComponent] });
    fixture = TestBed.createComponent(CompanyPriceListsSectionComponent);
    fixture.componentRef.setInput('lists', [LIST]);
    fixture.componentRef.setInput('prices', [PRICE]);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.componentRef.setInput('selectedListId', 'l-1');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar listas y precios con nombre de producto', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="price-list-row"]')).toHaveLength(
      1,
    );
    expect(fixture.nativeElement.querySelectorAll('[data-testid="price-item-row"]')).toHaveLength(
      1,
    );
    expect(fixture.nativeElement.textContent).toContain('Mayorista');
    expect(fixture.nativeElement.textContent).toContain('Producto demo');
  });

  it('debe emitir selección, edición y creación', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const selected: CompanyPriceList[] = [];
    const edited: CompanyPriceList[] = [];
    let created = 0;

    component.selectList.subscribe((value) => selected.push(value));
    component.editList.subscribe((value) => edited.push(value));
    component.createList.subscribe(() => (created += 1));

    fixture.nativeElement.querySelector('[data-testid="select-price-list"]').click();
    fixture.nativeElement.querySelector('[data-testid="edit-price-list"]').click();
    fixture.nativeElement.querySelector('[data-testid="new-price-list"]').click();

    expect(selected).toEqual([LIST]);
    expect(edited).toEqual([LIST]);
    expect(created).toBe(1);
  });
});
