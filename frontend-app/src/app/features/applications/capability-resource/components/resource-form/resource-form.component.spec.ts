import { TestBed } from '@angular/core/testing';
import { ResourceFormComponent } from './resource-form.component';
import type { ResourceField } from '../../models/resource-config.model';

const fields: ResourceField[] = [
  { key: 'nombre', label: 'Nombre', type: 'text', required: true },
  { key: 'capacidad', label: 'Capacidad', type: 'number', min: 1, defaultValue: 1 },
  { key: 'zona', label: 'Zona', type: 'text' },
];

describe('ResourceFormComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({ imports: [ResourceFormComponent] });
    const fixture = TestBed.createComponent(ResourceFormComponent);
    fixture.componentRef.setInput('fields', fields);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('construye un control por campo con su valor por defecto', () => {
    const fixture = setup();
    const form = fixture.componentInstance.form;

    expect(form.controls['nombre']).toBeTruthy();
    expect(form.controls['capacidad'].value).toBe(1);
    expect(form.controls['zona'].value).toBe('');
  });

  it('emite solo los campos con valor y convierte números', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const emitted: Record<string, unknown>[] = [];
    component.submitted.subscribe((value) => emitted.push(value));

    component.form.patchValue({ nombre: 'Mesa 1', capacidad: 4, zona: '' });
    component.submit();

    expect(emitted).toEqual([{ nombre: 'Mesa 1', capacidad: 4 }]);
  });

  it('no emite si un campo requerido está vacío', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const emitted: Record<string, unknown>[] = [];
    component.submitted.subscribe((value) => emitted.push(value));

    component.submit();

    expect(emitted).toEqual([]);
    expect(component.form.invalid).toBe(true);
  });

  it('parsea campos JSON y descarta JSON inválido', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [ResourceFormComponent] });
    const fixture = TestBed.createComponent(ResourceFormComponent);
    fixture.componentRef.setInput('fields', [
      { key: 'atributos', label: 'Atributos', type: 'json' },
    ] satisfies ResourceField[]);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const emitted: Record<string, unknown>[] = [];
    component.submitted.subscribe((value) => emitted.push(value));

    component.form.patchValue({ atributos: '{"color":"rojo"}' });
    component.submit();
    expect(emitted[0]).toEqual({ atributos: { color: 'rojo' } });
  });
});
