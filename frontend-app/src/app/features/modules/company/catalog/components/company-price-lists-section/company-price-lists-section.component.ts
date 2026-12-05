import { Component, computed, input, output } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type {
  CompanyCatalogRow,
  CompanyPriceItem,
  CompanyPriceItemView,
  CompanyPriceList,
} from '@domains/company-catalog/public-api';

/** Sección de listas de precio y precios por producto. */
@Component({
  selector: 'app-company-price-lists-section',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-price-lists-section.component.html',
})
export default class CompanyPriceListsSectionComponent {
  readonly lists = input<readonly CompanyPriceList[]>([]);
  readonly prices = input<readonly CompanyPriceItem[]>([]);
  readonly products = input<readonly CompanyCatalogRow[]>([]);
  readonly selectedListId = input<string | null>(null);
  readonly loading = input(false);
  readonly pricesLoading = input(false);
  readonly error = input<string | null>(null);
  readonly pricesError = input<string | null>(null);

  readonly createList = output<void>();
  readonly editList = output<CompanyPriceList>();
  readonly selectList = output<CompanyPriceList>();
  readonly createPrice = output<void>();
  readonly editPrice = output<CompanyPriceItem>();
  readonly removePrice = output<CompanyPriceItem>();

  readonly selectedList = computed(
    () => this.lists().find((list) => list.id === this.selectedListId()) ?? null,
  );

  private readonly productNames = computed(
    () => new Map(this.products().map((product) => [product.id, product.name])),
  );

  readonly priceRows = computed<CompanyPriceItemView[]>(() =>
    this.prices().map((price) => ({
      ...price,
      productName: this.productNames().get(price.itemId) ?? price.itemId,
      price: price.priceCents / 100,
    })),
  );
}
