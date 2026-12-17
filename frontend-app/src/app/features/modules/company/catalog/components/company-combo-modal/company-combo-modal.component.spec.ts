import { TestBed } from '@angular/core/testing';
import { CompanyComboModalComponent } from './company-combo-modal.component';
import type { CatalogProduct } from '@domains/catalog/public-api';
import type { CompanyCombo } from '@domains/company-catalog/public-api';

const product: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Café',
  description: '',
  category: '',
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
  createdAt: '',
  updatedAt: '',
};

const combo: CompanyCombo = {
  id: 'combo-1',
  companyId: 'e-1',
  sku: 'COMBO-1',
  name: 'Desayuno',
  description: '',
  barcode: '7500000000001',
  price: 100,
  totalCost: 50,
  margin: 50,
  status: 'activo',
  components: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyComboModalComponent', () => {
  const setup = async (mode: 'create' | 'edit' = 'create', item: CompanyCombo | null = null) => {
    await TestBed.configureTestingModule({
      imports: [CompanyComboModalComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyComboModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('products', [product]);
    fixture.detectChanges();
    return fixture;
  };

  it('debe construir el payload con productos seleccionados', async () => {
    const fixture = await setup();
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    fixture.componentInstance.form.patchValue({
      sku: 'COMBO-1',
      name: 'Desayuno',
      price: '150.00',
    });
    fixture.componentInstance.selectProduct(0, 'p-1');
    fixture.componentInstance.setQuantity(0, '2');
    fixture.componentInstance.submit();

    expect(saved).toHaveBeenCalledWith(
      expect.objectContaining({
        sku: 'COMBO-1',
        name: 'Desayuno',
        price: '150.00',
        components: [{ productId: 'p-1', sku: 'SKU-1', name: 'Café', quantity: 2 }],
      }),
    );
  });

  it('debe autogenerar SKU y código de barras desde el nombre y respetar edición manual', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.form.controls.name.setValue('Desayuno Familiar');
    fixture.detectChanges();
    expect(component.form.controls.sku.value).toBe('DESAYUNO-FAMILIAR');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="combo-sku"]') as HTMLInputElement).value,
    ).toBe('DESAYUNO-FAMILIAR');
    expect(component.form.controls.barcode.value).toMatch(/^\d{13}$/);

    component.form.controls.sku.setValue('COMBO-X');
    component.form.controls.name.setValue('Otro combo');
    expect(component.form.controls.sku.value).toBe('COMBO-X');
  });

  it('debe conservar SKU y código de barras al editar', async () => {
    const fixture = await setup('edit', combo);
    const component = fixture.componentInstance;

    expect(component.form.controls.sku.value).toBe('COMBO-1');
    expect(component.form.controls.sku.disabled).toBe(true);
    component.form.controls.name.setValue('Otro combo');
    fixture.detectChanges();
    expect(component.form.controls.sku.value).toBe('COMBO-1');
    expect(component.form.controls.barcode.value).toBe('7500000000001');
  });

  it('debe agregar, quitar y cerrar', async () => {
    const fixture = await setup();
    const dismissed = vi.fn();
    fixture.componentInstance.dismiss.subscribe(dismissed);

    fixture.componentInstance.addComponent();
    expect(fixture.componentInstance.components()).toHaveLength(2);
    fixture.componentInstance.removeComponent(1);
    expect(fixture.componentInstance.components()).toHaveLength(1);

    fixture.componentInstance.close();
    expect(dismissed).toHaveBeenCalled();
  });
});
