import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanySerialSectionComponent from './company-serial-section.component';
import type { CompanySerialUnitView } from '@domains/company-catalog/public-api';
import type { CatalogProduct } from '@domains/catalog/public-api';

const PRODUCT: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Equipo',
  description: '',
  category: 'Electronics',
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
  trackSerial: true,
};

const UNIT: CompanySerialUnitView = {
  id: 'u-1',
  companyId: 'e-1',
  itemId: 'p-1',
  serial: 'SN-2026-0001',
  imei: '356789012345678',
  locationId: null,
  status: 'disponible',
  metadata: {},
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  statusLabel: 'Disponible',
};

describe('CompanySerialSectionComponent', () => {
  let fixture: ComponentFixture<CompanySerialSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanySerialSectionComponent] });
    fixture = TestBed.createComponent(CompanySerialSectionComponent);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.componentRef.setInput('selectedProductId', 'p-1');
    fixture.componentRef.setInput('unitRows', [UNIT]);
    fixture.componentRef.setInput('serializationEnabled', true);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar las series del producto', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="serial-row"]')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('SN-2026-0001');
    expect(fixture.nativeElement.textContent).toContain('Disponible');
  });

  it('debe emitir selección, activación y creación', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const selected: string[] = [];
    const toggles: boolean[] = [];
    let created = 0;

    component.selectProduct.subscribe((value) => selected.push(value));
    component.toggleSerialization.subscribe((value) => toggles.push(value));
    component.create.subscribe(() => (created += 1));

    const select = fixture.nativeElement.querySelector(
      '[data-testid="serial-product"]',
    ) as HTMLSelectElement;
    select.value = 'p-1';
    select.dispatchEvent(new Event('change'));
    const toggle = fixture.nativeElement.querySelector(
      '[data-testid="serial-enabled"]',
    ) as HTMLInputElement;
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change'));
    fixture.nativeElement.querySelector('[data-testid="new-serial-unit"]').click();

    expect(selected).toEqual(['p-1']);
    expect(toggles).toEqual([false]);
    expect(created).toBe(1);
  });
});
