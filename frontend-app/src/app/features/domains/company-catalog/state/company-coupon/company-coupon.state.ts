import type { CompanyCoupon } from '../../models/company-coupon.model';

/** Estado de cupones de la empresa. */
export interface CompanyCouponState {
  coupons: CompanyCoupon[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  lastSaved: CompanyCoupon | null;
  lastRemovedId: string | null;
}
