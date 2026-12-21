import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyCouponModalComponent } from './company-coupon-modal.component';
import type { CompanyCoupon, CompanyCouponFormValue } from '@domains/company-catalog/public-api';

const COUPON: CompanyCoupon = {
  id: 'c-1',
  companyId: 'e-1',
  code: 'VERANO-25',
  name: 'Verano',
  type: 'porcentaje',
  value: 10,
  minPurchaseCents: 50000,
  maxDiscountCents: null,
  maxUses: 100,
  currentUses: 3,
  from: '2026-12-01',
  to: '2026-12-31',
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyCouponModalComponent', () => {
  let fixture: ComponentFixture<CompanyCouponModalComponent>;

  const setup = (item: CompanyCoupon | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyCouponModalComponent] });
    fixture = TestBed.createComponent(CompanyCouponModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar el cupón al editar', () => {
    const fixture = setup(COUPON);
    const form = fixture.componentInstance.form;

    expect(form.controls.code.value).toBe('VERANO-25');
    expect(form.controls.value.value).toBe('10');
    expect(form.controls.minPurchase.value).toBe('500.00');
    expect(form.controls.maxUses.value).toBe('100');

    form.controls.name.setValue('Verano Plus');
    expect(form.controls.code.value).toBe('VERANO-25');
  });

  it('debe autogenerar el código desde el nombre y respetar edición manual', () => {
    const fixture = setup();
    const component = fixture.componentInstance;

    component.form.controls.name.setValue('Verano 2026');
    fixture.detectChanges();
    expect(component.form.controls.code.value).toBe('VERANO-2026');
    expect(
      (fixture.nativeElement.querySelector('[data-testid="coupon-code"]') as HTMLInputElement)
        .value,
    ).toBe('VERANO-2026');

    component.form.controls.code.setValue('MANUAL');
    component.form.controls.name.setValue('Otro cupón');
    expect(component.form.controls.code.value).toBe('MANUAL');
  });

  // regression: coupon-max-uses-number-input — el input number entrega un number y submit hacía .trim()
  it('debe emitir usos máximos cuando el input number entrega un número', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyCouponFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.patchValue({
      code: 'VERANO-25',
      name: 'Verano',
      value: '10',
      from: '2026-12-01',
      to: '2026-12-31',
    });
    const maxUsesInput = fixture.nativeElement.querySelector(
      '[data-testid="coupon-max-uses"]',
    ) as HTMLInputElement;
    maxUsesInput.value = '25';
    maxUsesInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    component.submit();

    expect(saved).toEqual([expect.objectContaining({ maxUses: 25 })]);
  });

  it('debe emitir el cupón normalizado', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyCouponFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({
      code: 'verano-25',
      name: ' Verano ',
      type: 'porcentaje',
      value: '10',
      minPurchase: '500.00',
      maxDiscount: '',
      maxUses: '100',
      from: '2026-12-01',
      to: '2026-12-31',
      active: true,
    });
    component.submit();

    expect(saved).toEqual([
      {
        code: 'VERANO-25',
        name: 'Verano',
        type: 'porcentaje',
        value: '10',
        minPurchase: '500.00',
        maxDiscount: '',
        maxUses: 100,
        from: '2026-12-01',
        to: '2026-12-31',
        active: true,
      },
    ]);
  });
});
