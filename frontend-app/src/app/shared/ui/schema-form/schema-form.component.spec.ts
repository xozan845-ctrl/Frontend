import { TestBed } from '@angular/core/testing';
import { SchemaFormComponent } from './schema-form.component';
describe('SchemaFormComponent', () => {
  it('debe impedir el envío cuando falta un campo obligatorio y emitir solo valores locales válidos', () => {
    const fixture = TestBed.createComponent(SchemaFormComponent);
    fixture.componentRef.setInput('schema', {
      id: 'item',
      title: 'Artículo',
      featureKey: 'catalogo.items',
      fields: [{ key: 'nombre', label: 'Nombre', type: 'text', required: true }],
    });
    fixture.detectChanges();
    const emitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(emitted);
    fixture.componentInstance.submit();
    expect(emitted).not.toHaveBeenCalled();
    fixture.componentInstance.view().form.controls['nombre'].setValue('Producto');
    fixture.componentInstance.submit();
    expect(emitted).toHaveBeenCalledWith({ nombre: 'Producto' });
  });
  it('debe ocultar acciones cuando solo se admite lectura', () => {
    const fixture = TestBed.createComponent(SchemaFormComponent);
    fixture.componentRef.setInput('schema', {
      id: 'item',
      title: 'Artículo',
      featureKey: 'catalogo.items',
      fields: [],
    });
    fixture.componentRef.setInput('readOnly', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
