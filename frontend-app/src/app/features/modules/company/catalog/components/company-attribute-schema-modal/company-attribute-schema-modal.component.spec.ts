import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyAttributeSchemaModalComponent } from './company-attribute-schema-modal.component';
import type {
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
} from '@domains/company-catalog/public-api';

const SCHEMA: CompanyAttributeSchema = {
  id: 'a-1',
  companyId: 'e-1',
  type: 'producto',
  category: 'Periféricos',
  version: 1,
  active: true,
  fields: [{ key: 'color', label: 'Color', type: 'string', options: [], required: true }],
};

describe('CompanyAttributeSchemaModalComponent', () => {
  let fixture: ComponentFixture<CompanyAttributeSchemaModalComponent>;

  const setup = (item: CompanyAttributeSchema | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyAttributeSchemaModalComponent] });
    fixture = TestBed.createComponent(CompanyAttributeSchemaModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar el esquema al editar', () => {
    const fixture = setup(SCHEMA);
    const form = fixture.componentInstance.form;

    expect(form.controls.category.value).toBe('Periféricos');
    expect(fixture.componentInstance.fields.length).toBe(1);
    expect(fixture.componentInstance.fields.at(0).getRawValue()).toMatchObject({
      key: 'color',
      label: 'Color',
    });
  });

  it('debe emitir los campos normalizados', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyAttributeSchemaFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.controls.category.setValue('Periféricos');
    component.fields.at(0).setValue({
      key: 'color',
      label: ' Color ',
      type: 'select',
      options: 'Negro, Blanco',
      required: true,
    });
    component.submit();

    expect(saved[0]).toEqual({
      type: 'producto',
      category: 'Periféricos',
      fields: [
        {
          key: 'color',
          label: 'Color',
          type: 'select',
          options: ['Negro', 'Blanco'],
          required: true,
        },
      ],
    });
  });
});
