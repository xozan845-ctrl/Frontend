import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanyCouponsSectionComponent from './company-coupons-section.component';
import type { CompanyCouponView } from '@domains/company-catalog/public-api';

const COUPON: CompanyCouponView = {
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
  typeLabel: 'Porcentaje',
  valueLabel: '10%',
  minPurchase: 500,
  maxDiscount: null,
  usesLabel: '3 / 100',
};

describe('CompanyCouponsSectionComponent', () => {
  let fixture: ComponentFixture<CompanyCouponsSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyCouponsSectionComponent] });
    fixture = TestBed.createComponent(CompanyCouponsSectionComponent);
    fixture.componentRef.setInput('coupons', [COUPON]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar el cupón con valor y vigencia', () => {
    const fixture = setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="coupon-row"]')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('VERANO-25');
    expect(fixture.nativeElement.textContent).toContain('10%');
    expect(fixture.nativeElement.textContent).toContain('2026-12-01');
  });

  it('debe emitir creación, edición y eliminación', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    let created = 0;
    const edited: string[] = [];
    const removed: string[] = [];

    component.create.subscribe(() => (created += 1));
    component.edit.subscribe((coupon) => edited.push(coupon.id));
    component.remove.subscribe((coupon) => removed.push(coupon.id));

    fixture.nativeElement.querySelector('[data-testid="new-coupon"]').click();
    fixture.nativeElement.querySelector('[data-testid="edit-coupon"]').click();
    fixture.nativeElement.querySelector('[data-testid="delete-coupon"]').click();

    expect(created).toBe(1);
    expect(edited).toEqual(['c-1']);
    expect(removed).toEqual(['c-1']);
  });
});
