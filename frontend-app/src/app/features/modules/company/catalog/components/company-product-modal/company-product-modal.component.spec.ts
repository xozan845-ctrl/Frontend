import { TestBed } from '@angular/core/testing';
import { CompanyProductModalComponent } from './company-product-modal.component';
import type { CompanyCatalogRow } from '@domains/company-catalog/public-api';

function makeRow(overrides: Partial<CompanyCatalogRow> = {}): CompanyCatalogRow {
  return {
    id: 'p-1',
    kind: 'producto',
    code: 'SKU-1',
    name: 'Teclado',
    description: 'Demo',
    category: 'Periféricos',
    brand: 'Marca Demo',
    barcode: '750123',
    price: 100,
    cost: 50,
    margin: 50,
    stock: 10,
    minStock: 2,
    maxStock: 20,
    durationMinutes: null,
    status: 'activo',
    unit: 'Unidad (u)',
    allowFractions: false,
    purchaseUnit: 'Igual que la de venta',
    contentAmount: 0,
    contentUnit: 'Sin contenido',
    priceType: 'fijo',
    costType: 'fijo',
    warrantyMonths: 12,
    isRawMaterial: false,
    location: 'Estante 1',
    createdAt: '2026-10-27T00:00:00.000Z',
    updatedAt: '2026-10-27T00:00:00.000Z',
    ...overrides,
  };
}

describe('CompanyProductModalComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyProductModalComponent],
    }).compileComponents();
    return TestBed.createComponent(CompanyProductModalComponent);
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
  });

  it('no debe renderizar el diálogo cuando está cerrado', async () => {
    const fixture = await setup();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="company-product-modal"]')).toBeNull();
  });

  it('debe abrir en modo producto y alternar a servicio', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-product-modal"]'),
    ).not.toBeNull();
    expect(fixture.componentInstance.isService()).toBe(false);

    fixture.nativeElement.querySelector('[data-testid="modal-type-servicio"]').click();
    fixture.detectChanges();

    expect(fixture.componentInstance.isService()).toBe(true);
    expect(fixture.componentInstance.form.controls.unit.value).toBe('Hora (h)');
  });

  it('debe precargar una fila en modo edición y bloquear el código', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('item', makeRow());
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.name.value).toBe('Teclado');
    expect(fixture.componentInstance.form.controls.code.value).toBe('SKU-1');
    expect(fixture.componentInstance.form.controls.code.disabled).toBe(true);
    expect(fixture.componentInstance.form.controls.stock.value).toBe(10);
    expect(fixture.componentInstance.form.controls.stock.disabled).toBe(true);
  });

  it('debe emitir el payload del producto', async () => {
    const fixture = await setup();
    const emit = vi.fn();
    fixture.componentInstance.save.subscribe(emit);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    fixture.componentInstance.form.patchValue({
      name: 'Camisa',
      code: 'CAM-1',
      price: '250.00',
      cost: '150.00',
      stock: 5,
    });
    fixture.componentInstance.submitForm();

    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'producto',
        name: 'Camisa',
        code: 'CAM-1',
        price: '250.00',
        cost: '150.00',
        stock: 5,
      }),
    );
  });

  // regression: warrantyMonths-number-input — los inputs number entregan un number y submitForm hacía .trim()
  it('debe emitir garantía y stock máximo cuando los inputs number entregan números', async () => {
    const fixture = await setup();
    const emit = vi.fn();
    fixture.componentInstance.save.subscribe(emit);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.form.patchValue({
      name: 'Telefono',
      code: 'TEL-1',
      price: '1200.00',
    });

    const warrantyInput = fixture.nativeElement.querySelector(
      '[data-testid="product-modal-warranty"]',
    ) as HTMLInputElement;
    const maxStockInput = fixture.nativeElement.querySelector(
      '[data-testid="product-modal-max-stock"]',
    ) as HTMLInputElement;
    warrantyInput.value = '12';
    warrantyInput.dispatchEvent(new Event('input'));
    maxStockInput.value = '5';
    maxStockInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    component.submitForm();

    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ warrantyMonths: 12, maxStock: 5 }));
  });

  it('debe permitir escribir una marca nueva y emitirla (R-PS-05)', async () => {
    const fixture = await setup();
    const emit = vi.fn();
    fixture.componentInstance.save.subscribe(emit);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const brandInput = fixture.nativeElement.querySelector(
      '[data-testid="product-modal-brand"]',
    ) as HTMLElement;
    expect(brandInput.tagName).toBe('INPUT');

    fixture.componentInstance.form.patchValue({
      name: 'Camisa',
      code: 'CAM-2',
      price: '250.00',
      brand: 'Marca Nueva',
    });
    fixture.componentInstance.submitForm();

    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ brand: 'Marca Nueva' }));
  });

  it('no debe emitir si el formulario es inválido', async () => {
    const fixture = await setup();
    const emit = vi.fn();
    fixture.componentInstance.save.subscribe(emit);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    fixture.componentInstance.submitForm();

    expect(emit).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.controls.name.touched).toBe(true);
  });

  it('debe conservar el código y el código de barras al editar aunque cambie el nombre', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('item', makeRow());
    fixture.detectChanges();

    fixture.componentInstance.form.controls.name.setValue('Teclado editado');
    expect(fixture.componentInstance.form.controls.code.value).toBe('SKU-1');
    expect(fixture.componentInstance.form.controls.barcode.value).toBe('750123');
  });

  it('debe autogenerar SKU y código de barras desde el nombre en creación', async () => {
    const fixture = await setup();
    const emit = vi.fn();
    fixture.componentInstance.save.subscribe(emit);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.form.controls.name.setValue('Camisa Polo');
    fixture.detectChanges();

    expect(component.form.controls.code.value).toBe('CAMISA-POLO');
    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="product-modal-code"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('CAMISA-POLO');
    expect(component.form.controls.barcode.value).toMatch(/^\d{13}$/);

    component.form.controls.code.setValue('MANUAL-1');
    component.form.controls.name.setValue('Pantalón');
    expect(component.form.controls.code.value).toBe('MANUAL-1');
  });

  it('debe mostrar el escaneo como próximamente y cerrar', async () => {
    const fixture = await setup();
    const dismissed = vi.fn();
    fixture.componentInstance.dismiss.subscribe(dismissed);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const scanButton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Escanear'));
    expect(scanButton?.disabled).toBe(true);
    expect(scanButton?.textContent).toContain('Próximamente');

    fixture.componentInstance.close();
    expect(dismissed).toHaveBeenCalled();
  });
});
