import { Component, input, output } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type { CompanyCoupon, CompanyCouponView } from '@domains/company-catalog/public-api';

/** Sección de cupones de descuento. */
@Component({
  selector: 'app-company-coupons-section',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-coupons-section.component.html',
})
export default class CompanyCouponsSectionComponent {
  readonly coupons = input<readonly CompanyCouponView[]>([]);
  readonly loading = input(false);
  readonly error = input<string | null>(null);

  readonly create = output<void>();
  readonly edit = output<CompanyCoupon>();
  readonly remove = output<CompanyCoupon>();
}
