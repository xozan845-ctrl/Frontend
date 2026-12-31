import { TestBed } from '@angular/core/testing';
import { CreateStoreProductModalComponent } from './create-store-product-modal.component';
import type { CreateStoreProductDraft } from '../../models/store-wizard.model';

const draft: CreateStoreProductDraft = {
  sku: 'SKU-001',
  name: 'Producto demo',
  description: 'Descripción',
  category: 'General',
  basePrice: '100.00',
  stock: 5,
  salePrice: 115,
};

describe('CreateStoreProductModalComponent', () => {
  const setup = async (open = true, product: CreateStoreProductDraft | null = null) => {
    await TestBed.configureTestingModule({
      imports: [CreateStoreProductModalComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CreateStoreProductModalComponent);
    fixture.componentRef.setInput('open', open);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('no debe renderizar el diálogo cerrado', async () => {
    const fixture = await setup(false);

    expect(fixture.nativeElement.querySelector('[data-testid="new-product-modal"]')).toBeNull();
  });

  it('debe exponer el diálogo modal accesible con título asociado', async () => {
    const fixture = await setup();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="new-product-modal"]',
    );

    expect(dialog?.getAttribute('role')).toBe('dialog');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-labelledby')).toBe('create-store-product-title');
    expect(dialog?.querySelector('#create-store-product-title')?.textContent).toContain(
      'Nuevo producto',
    );
  });

  it('debe emitir el producto con los campos normalizados', async () => {
    const fixture = await setup();
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    fixture.componentInstance.form.setValue({
      sku: 'SKU-001',
      name: '  Producto demo  ',
      description: '  Descripción  ',
      category: '  General  ',
      basePrice: '100.00',
      stock: 5,
      salePrice: 115,
    });
    fixture.componentInstance.submit();

    expect(saved).toHaveBeenCalledWith({
      sku: 'SKU-001',
      name: 'Producto demo',
      description: 'Descripción',
      category: 'General',
      basePrice: '100.00',
      stock: 5,
      salePrice: 115,
    });
  });

  it('no debe aceptar un precio por debajo del 115 % del precio base', async () => {
    const fixture = await setup();
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    fixture.componentInstance.form.setValue({ ...draft, salePrice: 114.99 });
    fixture.componentInstance.submit();

    expect(saved).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.controls.salePrice.hasError('min')).toBe(true);
  });

  it('no debe emitir un producto inválido', async () => {
    const fixture = await setup();
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    fixture.componentInstance.form.patchValue({ sku: '', name: '', basePrice: 'abc' });
    fixture.componentInstance.submit();

    expect(saved).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.invalid).toBe(true);
  });

  it('debe autogenerar el SKU desde el nombre y respetar edición manual', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.form.controls.name.setValue('Producto Nuevo');
    fixture.detectChanges();
    expect(component.form.controls.sku.value).toBe('PRODUCTO-NUEVO');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="new-product-sku"]') as HTMLInputElement)
        .value,
    ).toBe('PRODUCTO-NUEVO');

    component.form.controls.sku.setValue('SKU-MANUAL');
    component.form.controls.name.setValue('Otro nombre');
    expect(component.form.controls.sku.value).toBe('SKU-MANUAL');
  });

  it('debe precargar el producto al editar', async () => {
    const fixture = await setup(true, draft);

    expect(fixture.componentInstance.isEditing()).toBe(true);
    expect(fixture.componentInstance.form.getRawValue()).toEqual(draft);
    expect(fixture.nativeElement.textContent).toContain('Editar producto');

    fixture.componentInstance.form.controls.name.setValue('Producto editado');
    expect(fixture.componentInstance.form.controls.sku.value).toBe('SKU-001');
  });

  it('debe cerrar con el botón y con Escape', async () => {
    const fixture = await setup();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    (
      fixture.nativeElement.querySelector('button[aria-label="Cerrar"]') as HTMLButtonElement
    ).click();
    fixture.componentInstance.onEscape();

    expect(closed).toHaveBeenCalledTimes(2);
  });
});
