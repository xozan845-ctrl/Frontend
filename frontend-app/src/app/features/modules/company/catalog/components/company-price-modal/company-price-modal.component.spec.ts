import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyPriceModalComponent } from './company-price-modal.component';
import type {
  CompanyCatalogRow,
  CompanyPriceItem,
  CompanyPriceItemFormValue,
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

describe('CompanyPriceModalComponent', () => {
  let fixture: ComponentFixture<CompanyPriceModalComponent>;

  const setup = (item: CompanyPriceItem | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyPriceModalComponent] });
    fixture = TestBed.createComponent(CompanyPriceModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar el precio en unidades al editar', () => {
    const fixture = setup(PRICE);
    const form = fixture.componentInstance.form;

    expect(form.controls.itemId.value).toBe('prod-1');
    expect(form.controls.fromQuantity.value).toBe(1);
    expect(form.controls.toQuantity.value).toBe('10');
    expect(form.controls.price.value).toBe('1500.00');
  });

  it('debe emitir el precio normalizado', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyPriceItemFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({
      itemId: 'prod-1',
      fromQuantity: 2,
      toQuantity: '12',
      price: '1999.99',
    });
    component.submit();

    expect(saved).toEqual([
      { itemId: 'prod-1', fromQuantity: 2, toQuantity: 12, price: '1999.99' },
    ]);
  });

  it('debe enviar hasta cantidad nula cuando se deja vacío', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyPriceItemFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({ itemId: 'prod-1', fromQuantity: 1, toQuantity: '', price: '10' });
    component.submit();

    expect(saved[0].toQuantity).toBeNull();
  });
});
