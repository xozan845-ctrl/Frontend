import { TestBed } from '@angular/core/testing';
import { BarcodeFormComponent } from './barcode-form.component';

describe('BarcodeFormComponent', () => {
  const setup = async (error: string | null = null) => {
    await TestBed.configureTestingModule({ imports: [BarcodeFormComponent] }).compileComponents();
    const fixture = TestBed.createComponent(BarcodeFormComponent);
    fixture.componentRef.setInput('error', error);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe emitir una etiqueta válida y reiniciar el formulario', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const created = vi.fn();
    component.createLabel.subscribe(created);
    component.form.patchValue({
      productName: '  Camisa  ',
      sku: '  SKU-1  ',
      symbology: 'CODE128',
      code: '  BC-1  ',
      copies: 4,
    });

    component.submit();

    expect(created).toHaveBeenCalledWith({
      productName: 'Camisa',
      sku: 'SKU-1',
      symbology: 'CODE128',
      code: 'BC-1',
      copies: 4,
    });
    expect(component.form.controls.productName.value).toBe('');
    expect(component.form.controls.copies.value).toBe(1);
  });

  it('no debe emitir etiquetas inválidas', async () => {
    const fixture = await setup();
    const created = vi.fn();
    fixture.componentInstance.createLabel.subscribe(created);

    fixture.componentInstance.submit();

    expect(created).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.controls.productName.touched).toBe(true);
  });

  it('debe autogenerar SKU y código desde el producto y permitir edición manual', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.form.controls.productName.setValue('Camisa Polo');
    fixture.detectChanges();
    expect(component.form.controls.sku.value).toBe('CAMISA-POLO');
    expect(component.form.controls.code.value).toMatch(/^\d{13}$/);
    expect((fixture.nativeElement.querySelector('#barcode-sku') as HTMLInputElement).value).toBe(
      'CAMISA-POLO',
    );
    expect((fixture.nativeElement.querySelector('#barcode-code') as HTMLInputElement).value).toBe(
      component.form.controls.code.value,
    );

    component.form.controls.symbology.setValue('CODE128');
    fixture.detectChanges();
    expect(component.form.controls.code.value).toBe('BC-CAMISAPOLO');

    component.form.controls.code.setValue('BC-MANUAL');
    component.form.controls.symbology.setValue('EAN13');
    expect(component.form.controls.code.value).toBe('BC-MANUAL');

    component.form.controls.sku.setValue('SKU-MANUAL');
    component.form.controls.productName.setValue('Pantalón');
    expect(component.form.controls.sku.value).toBe('SKU-MANUAL');
  });

  it('debe mostrar el error de la etiqueta', async () => {
    const fixture = await setup('Código inválido');

    expect(fixture.nativeElement.textContent).toContain('Código inválido');
  });
});
