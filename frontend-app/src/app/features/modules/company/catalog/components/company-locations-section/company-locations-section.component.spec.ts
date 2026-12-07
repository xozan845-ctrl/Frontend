import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanyLocationsSectionComponent from './company-locations-section.component';
import type { CompanyLocation, CompanyLocationStock } from '@domains/company-catalog/public-api';
import type { CatalogProduct } from '@domains/catalog/public-api';

const LOCATION: CompanyLocation = {
  id: 'loc-1',
  companyId: 'e-1',
  businessId: null,
  code: 'BOD-01',
  name: 'Bodega central',
  type: 'bodega',
  address: '',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const STOCK: CompanyLocationStock = {
  locationId: 'loc-1',
  locationCode: 'BOD-01',
  locationName: 'Bodega central',
  itemId: 'p-1',
  sku: 'SKU-1',
  name: 'Producto',
  stock: 5,
  totalStock: 15,
};

const PRODUCT: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Producto',
  description: '',
  category: 'Electronics',
  basePrice: 100,
  stock: 15,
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
};

describe('CompanyLocationsSectionComponent', () => {
  let fixture: ComponentFixture<CompanyLocationsSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyLocationsSectionComponent] });
    fixture = TestBed.createComponent(CompanyLocationsSectionComponent);
    fixture.componentRef.setInput('locations', [LOCATION]);
    fixture.componentRef.setInput('selectedLocationId', 'loc-1');
    fixture.componentRef.setInput('stock', [STOCK]);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar ubicaciones y stock', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="location-row"]')).toHaveLength(1);
    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="location-stock-row"]'),
    ).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Bodega central');
    expect(fixture.nativeElement.textContent).toContain('15');
  });

  it('debe emitir creación, edición, selección y ajuste de stock', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    let created = 0;
    const edited: string[] = [];
    const selected: string[] = [];
    const stockChanges: Array<{ itemId: string; stock: number }> = [];

    component.createLocation.subscribe(() => (created += 1));
    component.editLocation.subscribe((location) => edited.push(location.id));
    component.selectLocation.subscribe((location) => selected.push(location.id));
    component.setStock.subscribe((value) => stockChanges.push(value));

    fixture.nativeElement.querySelector('[data-testid="new-location"]').click();
    fixture.nativeElement.querySelector('[data-testid="edit-location"]').click();
    fixture.nativeElement.querySelector('[data-testid="select-location"]').click();
    const input = fixture.nativeElement.querySelector(
      '[data-testid="stock-input-p-1"]',
    ) as HTMLInputElement;
    input.value = '8';
    fixture.nativeElement.querySelector('[data-testid="save-stock-p-1"]').click();

    expect(created).toBe(1);
    expect(edited).toEqual(['loc-1']);
    expect(selected).toEqual(['loc-1']);
    expect(stockChanges).toEqual([{ itemId: 'p-1', stock: 8 }]);
  });

  it('debe emitir una transferencia válida', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const transfers: unknown[] = [];
    component.transfer.subscribe((value) => transfers.push(value));

    component.transferForm.setValue({
      itemId: 'p-1',
      originId: 'loc-1',
      destinationId: 'loc-2',
      quantity: 3,
    });
    component.submitTransfer();

    expect(transfers).toEqual([
      { itemId: 'p-1', originId: 'loc-1', destinationId: 'loc-2', quantity: 3 },
    ]);
  });
});
