import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_COUPON_REPOSITORY } from '../../repositories/company-coupon.repository';
import type { CompanyCouponRepository } from '../../repositories/company-coupon.repository';
import type { CompanyCoupon, CompanyCouponFormValue } from '../../models/company-coupon.model';
import { CompanyCouponStore } from './company-coupon.store';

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

const FORM: CompanyCouponFormValue = {
  code: 'VERANO-25',
  name: 'Verano',
  type: 'porcentaje',
  value: '10',
  minPurchase: '',
  maxDiscount: '',
  maxUses: null,
  from: '2026-12-01',
  to: '2026-12-31',
  active: true,
};

describe('CompanyCouponStore', () => {
  let repo: CompanyCouponRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      list: vi.fn(() => of([COUPON])),
      create: vi.fn(() => of({ ...COUPON, id: 'c-2' })),
      update: vi.fn(() => of({ ...COUPON, name: 'Actualizado' })),
      remove: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyCouponStore,
        { provide: COMPANY_COUPON_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyCouponStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar cupones y derivar la tabla', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.coupons()).toEqual([COUPON]));
    expect(store.couponCount()).toBe(1);
    expect(store.activeCouponCount()).toBe(1);
    expect(store.couponRows()[0].valueLabel).toBe('10%');
  });

  it('debe crear, actualizar y eliminar cupones', async () => {
    const store = setup();
    store.create(FORM);
    await vi.waitFor(() => expect(store.coupons()).toHaveLength(1));
    expect(store.lastSaved()?.id).toBe('c-2');

    store.update({ id: 'c-2', form: { ...FORM, name: 'Actualizado' } });
    await vi.waitFor(() =>
      expect(store.coupons().some((c) => c.name === 'Actualizado')).toBe(true),
    );

    store.remove('c-1');
    await vi.waitFor(() => expect(store.coupons()).toHaveLength(0));
    expect(store.lastRemovedId()).toBe('c-1');
    store.acknowledgeRemoved();
    expect(store.lastRemovedId()).toBeNull();
    store.acknowledgeSaved();
    expect(store.lastSaved()).toBeNull();
  });

  it('debe validar el cupón antes de llamar al API', () => {
    const store = setup();
    store.create({ ...FORM, code: 'x' });
    expect(store.error()).toContain('código');
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('debe reportar errores del API', async () => {
    const store = setup();
    vi.mocked(repo.list).mockReturnValueOnce(throwError(() => new Error('Sin permiso')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('Sin permiso'));

    vi.mocked(repo.create).mockReturnValueOnce(throwError(() => new Error('falló crear')));
    store.create(FORM);
    await vi.waitFor(() => expect(store.error()).toBe('falló crear'));

    vi.mocked(repo.update).mockReturnValueOnce(throwError(() => new Error('falló actualizar')));
    store.update({ id: 'c-1', form: FORM });
    await vi.waitFor(() => expect(store.error()).toBe('falló actualizar'));

    vi.mocked(repo.remove).mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    store.remove('c-1');
    await vi.waitFor(() => expect(store.error()).toBe('falló eliminar'));
  });
});
