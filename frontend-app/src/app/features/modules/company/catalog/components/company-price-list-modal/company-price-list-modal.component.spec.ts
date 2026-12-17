import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyPriceListModalComponent } from './company-price-list-modal.component';
import type {
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '@domains/company-catalog/public-api';

const LIST: CompanyPriceList = {
  id: 'l-1',
  companyId: 'e-1',
  code: 'mayorista',
  name: 'Mayorista',
  description: 'Precio por volumen',
  currency: 'NIO',
  segmentCode: 'mayorista',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyPriceListModalComponent', () => {
  let fixture: ComponentFixture<CompanyPriceListModalComponent>;

  const setup = (open = true, item: CompanyPriceList | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyPriceListModalComponent] });
    fixture = TestBed.createComponent(CompanyPriceListModalComponent);
    fixture.componentRef.setInput('open', open);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar la lista al editar', () => {
    const fixture = setup(true, LIST);
    const form = fixture.componentInstance.form;

    expect(form.controls.code.value).toBe('mayorista');
    expect(form.controls.name.value).toBe('Mayorista');
    expect(form.controls.isDefault.value).toBe(true);

    form.controls.name.setValue('Mayorista Plus');
    expect(form.controls.code.value).toBe('mayorista');
  });

  it('debe autogenerar el código desde el nombre y respetar edición manual', () => {
    const fixture = setup(true, null);
    const component = fixture.componentInstance;

    component.form.controls.name.setValue('Precio Mayorista 2026');
    fixture.detectChanges();
    expect(component.form.controls.code.value).toBe('precio_mayorista_2026');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="price-list-code"]') as HTMLInputElement)
        .value,
    ).toBe('precio_mayorista_2026');

    component.form.controls.code.setValue('mayorista_manual');
    component.form.controls.name.setValue('Otra lista');
    expect(component.form.controls.code.value).toBe('mayorista_manual');
  });

  it('debe emitir los valores normalizados al guardar', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyPriceListFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({
      code: 'mayorista',
      name: ' Mayorista ',
      description: ' Precio por volumen ',
      currency: 'nio',
      segmentCode: ' mayorista ',
      isDefault: true,
      active: true,
    });
    component.submit();

    expect(saved).toEqual([
      {
        code: 'mayorista',
        name: 'Mayorista',
        description: 'Precio por volumen',
        currency: 'NIO',
        segmentCode: 'mayorista',
        isDefault: true,
        active: true,
      },
    ]);
  });

  it('debe cerrar solo si no está guardando', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    let dismissed = 0;
    component.dismiss.subscribe(() => (dismissed += 1));

    component.close();
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    component.close();

    expect(dismissed).toBe(1);
  });
});
