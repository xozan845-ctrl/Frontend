import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyTariffModalComponent } from './company-tariff-modal.component';
import type { CompanyTariff, CompanyTariffFormValue } from '@domains/company-catalog/public-api';

const TARIFF: CompanyTariff = {
  id: 't-1',
  companyId: 'e-1',
  itemId: 'item-1',
  from: '2026-12-20',
  to: '2026-12-31',
  priceCents: 25000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyTariffModalComponent', () => {
  let fixture: ComponentFixture<CompanyTariffModalComponent>;

  const setup = (item: CompanyTariff | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyTariffModalComponent] });
    fixture = TestBed.createComponent(CompanyTariffModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar la tarifa al editar', () => {
    const fixture = setup(TARIFF);
    const form = fixture.componentInstance.form;

    expect(form.controls.from.value).toBe('2026-12-20');
    expect(form.controls.to.value).toBe('2026-12-31');
    expect(form.controls.price.value).toBe('250.00');
  });

  it('debe emitir la tarifa normalizada', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyTariffFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({ from: '2026-12-20', to: '2026-12-31', price: '250.00' });
    component.submit();

    expect(saved).toEqual([{ from: '2026-12-20', to: '2026-12-31', price: '250.00' }]);
  });
});
