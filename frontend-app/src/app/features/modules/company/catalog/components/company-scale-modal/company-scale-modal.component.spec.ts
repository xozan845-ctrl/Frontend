import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyScaleModalComponent } from './company-scale-modal.component';
import type { CompanyScale, CompanyScaleFormValue } from '@domains/company-catalog/public-api';

const SCALE: CompanyScale = {
  id: 's-1',
  companyId: 'e-1',
  itemId: 'item-1',
  fromQuantity: 10,
  toQuantity: 20,
  priceCents: 150000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyScaleModalComponent', () => {
  let fixture: ComponentFixture<CompanyScaleModalComponent>;

  const setup = (item: CompanyScale | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyScaleModalComponent] });
    fixture = TestBed.createComponent(CompanyScaleModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar la escala al editar', () => {
    const fixture = setup(SCALE);
    const form = fixture.componentInstance.form;

    expect(form.controls.fromQuantity.value).toBe(10);
    expect(form.controls.toQuantity.value).toBe('20');
    expect(form.controls.price.value).toBe('1500.00');
  });

  it('debe emitir la escala con hasta cantidad nula si se deja vacío', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyScaleFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({ fromQuantity: 5, toQuantity: '', price: '900.00' });
    component.submit();

    expect(saved).toEqual([{ fromQuantity: 5, toQuantity: null, price: '900.00' }]);
  });
});
