import { Component, computed, input, output } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type {
  CompanyCatalogRow,
  CompanyScale,
  CompanyScaleView,
  CompanyTariff,
  CompanyTariffView,
} from '@domains/company-catalog/public-api';

/** Tarifas por fecha y escalas por cantidad de un producto. */
@Component({
  selector: 'app-company-product-pricing-section',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-product-pricing-section.component.html',
  styleUrl: './company-product-pricing-section.component.css',
})
export default class CompanyProductPricingSectionComponent {
  readonly products = input<readonly CompanyCatalogRow[]>([]);
  readonly selectedItemId = input<string | null>(null);
  readonly tariffs = input<readonly CompanyTariff[]>([]);
  readonly scales = input<readonly CompanyScale[]>([]);
  readonly tariffsLoading = input(false);
  readonly scalesLoading = input(false);
  readonly tariffsError = input<string | null>(null);
  readonly scalesError = input<string | null>(null);

  readonly selectItem = output<string>();
  readonly createTariff = output<void>();
  readonly editTariff = output<CompanyTariff>();
  readonly removeTariff = output<CompanyTariff>();
  readonly createScale = output<void>();
  readonly editScale = output<CompanyScale>();
  readonly removeScale = output<CompanyScale>();

  readonly selectedProduct = computed(
    () => this.products().find((product) => product.id === this.selectedItemId()) ?? null,
  );

  readonly tariffRows = computed<CompanyTariffView[]>(() =>
    this.tariffs().map((tariff) => ({ ...tariff, price: tariff.priceCents / 100 })),
  );

  readonly scaleRows = computed<CompanyScaleView[]>(() =>
    this.scales().map((scale) => ({ ...scale, price: scale.priceCents / 100 })),
  );
}
