import { Component, inject, signal } from '@angular/core';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { VendorOffer } from '@domains/store-sales/public-api';
import { VendorOffersStore } from '@domains/store-sales/public-api';

/**
 * Ofertas del vendedor (ADR-29): lista paginada y edición del precio de reventa. La
 * página solo orquesta el `VendorOffersStore`; el HTTP y los errores viven en
 * las capas de estado/servicio (`R-CX-3`, `R-AR-9`).
 */
@Component({
  selector: 'app-vendor-products',
  standalone: true,
  imports: [AppCurrencyPipe, SkeletonLoaderComponent],
  templateUrl: './products.component.html',
})
export default class VendorProductsComponent {
  readonly offers = inject(VendorOffersStore);
  private readonly seoService = injectSeoPage(
    'Productos — Panel del vendedor',
    'Consulta tus ofertas publicadas, su stock y ajusta el precio de reventa.',
  );

  readonly priceDrafts = signal<Partial<Record<string, number>>>({});
  readonly validationError = signal<string | null>(null);

  private readonly loadOffers = this.offers.loadPage(1);

  priceOf(offer: VendorOffer): number {
    return this.priceDrafts()[offer.id] ?? offer.salePrice;
  }

  minimumPrice(offer: VendorOffer): number {
    return minimumResalePrice(offer.basePrice);
  }

  onPriceInput(offer: VendorOffer, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(value)) return;
    this.priceDrafts.update((drafts) => ({ ...drafts, [offer.id]: value }));
  }

  savePrice(offer: VendorOffer): void {
    const salePrice = this.priceOf(offer);
    if (!Number.isFinite(salePrice) || salePrice < this.minimumPrice(offer)) {
      this.validationError.set(
        `El precio de reventa debe ser al menos ${this.minimumPrice(offer).toFixed(2)}.`,
      );
      return;
    }

    this.validationError.set(null);
    this.offers.updatePrice({ offerId: offer.id, salePrice });
  }

  previousPage(): void {
    if (!this.offers.isFirstPage()) {
      this.offers.loadPage(this.offers.page() - 1);
    }
  }

  nextPage(): void {
    if (!this.offers.isLastPage()) {
      this.offers.loadPage(this.offers.page() + 1);
    }
  }

  refresh(): void {
    this.offers.refresh();
  }
}
