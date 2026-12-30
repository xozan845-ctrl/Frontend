import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { VendorOffer } from '@domains/store-sales/public-api';
import { VendorOffersStore } from '@domains/store-sales/public-api';
import type { RepartoEjemploFila, SegmentoReparto } from './products.types';

/**
 * Ofertas del vendedor (ADR-29): lista paginada y edición del precio de reventa y la
 * participación empresarial (7–35 %; vacío = automático por rotación). La página
 * explica el reparto automático de cada venta.
 */
@Component({
  selector: 'app-vendor-products',
  standalone: true,
  imports: [AppCurrencyPipe, ReactiveFormsModule, RouterLink, SkeletonLoaderComponent],
  templateUrl: './products.component.html',
})
export default class VendorProductsComponent {
  readonly offers = inject(VendorOffersStore);
  private readonly seoService = injectSeoPage(
    'Productos — Panel del vendedor',
    'Consulta tus ofertas publicadas, su stock, el precio de reventa y la participación empresarial.',
  );
  private readonly fb = inject(FormBuilder);

  readonly priceDrafts = signal<Partial<Record<string, number>>>({});
  readonly participationDrafts = signal<Partial<Record<string, number | null>>>({});
  readonly validationError = signal<string | null>(null);
  readonly showPublishForm = signal(false);
  readonly publishForm = this.fb.nonNullable.group({
    itemId: ['', Validators.required],
    salePrice: [0, [Validators.required, Validators.min(0)]],
  });

  readonly repartoEjemplo: readonly RepartoEjemploFila[] = [
    {
      etiqueta: 'Venta',
      detalle: 'Precio de reventa de la oferta',
      monto: 1150,
    },
    {
      etiqueta: 'Precio base',
      detalle: 'Precio base del producto',
      monto: 1000,
    },
    {
      etiqueta: 'Margen de reventa',
      detalle: 'Venta − precio base',
      monto: 150,
    },
    {
      etiqueta: 'Comisión plataforma (12 %)',
      detalle: '12 % del margen de reventa',
      monto: 18,
    },
    {
      etiqueta: 'Participación empresarial (7 %)',
      detalle: 'Mínimo automático del margen',
      monto: 10.5,
    },
    {
      etiqueta: 'Empresario',
      detalle: 'Precio base + participación empresarial',
      monto: 1010.5,
      destacada: true,
    },
    {
      etiqueta: 'Tienda / vendedor',
      detalle: 'Margen − comisión − participación',
      monto: 121.5,
      destacada: true,
    },
  ];

  readonly segmentosReparto: readonly SegmentoReparto[] = [
    { etiqueta: 'Precio base', porcentaje: 86.957, color: '#0055ff' },
    { etiqueta: 'Comisión plataforma', porcentaje: 1.565, color: '#f59e0b' },
    { etiqueta: 'Participación empresarial', porcentaje: 0.913, color: '#56606f' },
    { etiqueta: 'Tienda / vendedor', porcentaje: 10.565, color: '#059669' },
  ];

  private readonly loadOffers = this.offers.loadPage(1);
  private readonly loadProducts = this.offers.loadProducts();

  openPublishForm(): void {
    this.validationError.set(null);
    this.showPublishForm.set(true);
  }

  closePublishForm(): void {
    if (this.offers.publishing()) return;
    this.showPublishForm.set(false);
  }

  publishMinimumPrice(): number {
    const product = this.offers
      .publishableProducts()
      .find((item) => item.id === this.publishForm.controls.itemId.value);
    return product ? minimumResalePrice(product.basePrice) : 0;
  }

  selectPublishProduct(): void {
    const product = this.offers
      .publishableProducts()
      .find((item) => item.id === this.publishForm.controls.itemId.value);
    const salePrice = this.publishForm.controls.salePrice;
    const minimum = product ? minimumResalePrice(product.basePrice) : 0;
    salePrice.setValidators([Validators.required, Validators.min(minimum)]);
    salePrice.setValue(minimum);
    salePrice.updateValueAndValidity({ emitEvent: false });
  }

  async publishOffer(): Promise<void> {
    if (this.publishForm.invalid || this.offers.publishing()) {
      this.publishForm.markAllAsTouched();
      return;
    }
    this.validationError.set(null);
    const value = this.publishForm.getRawValue();
    const ok = await this.offers.publish(value.itemId, Number(value.salePrice));
    if (!ok) return;
    this.publishForm.reset({ itemId: '', salePrice: 0 });
    this.showPublishForm.set(false);
  }

  priceOf(offer: VendorOffer): number {
    return this.priceDrafts()[offer.id] ?? offer.salePrice;
  }

  participationOf(offer: VendorOffer): number | null {
    const drafts = this.participationDrafts();
    return offer.id in drafts ? (drafts[offer.id] ?? null) : offer.participacionEmpresaPorcentaje;
  }

  minimumPrice(offer: VendorOffer): number {
    return minimumResalePrice(offer.basePrice);
  }

  onPriceInput(offer: VendorOffer, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(value)) return;
    this.priceDrafts.update((drafts) => ({ ...drafts, [offer.id]: value }));
  }

  onParticipationInput(offer: VendorOffer, event: Event): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    const value = raw === '' ? null : Number(raw);
    this.participationDrafts.update((drafts) => ({ ...drafts, [offer.id]: value }));
  }

  savePrice(offer: VendorOffer): void {
    const salePrice = this.priceOf(offer);
    if (!Number.isFinite(salePrice) || salePrice < this.minimumPrice(offer)) {
      this.validationError.set(
        `El precio de reventa debe ser al menos ${this.minimumPrice(offer).toFixed(2)}.`,
      );
      return;
    }
    const participation = this.participationOf(offer);
    if (
      participation !== null &&
      (!Number.isInteger(participation) || participation < 7 || participation > 35)
    ) {
      this.validationError.set(
        'La participación empresarial debe ser un entero entre 7 y 35 % (o vacío para automático).',
      );
      return;
    }

    this.validationError.set(null);
    this.offers.updatePrice({
      offerId: offer.id,
      salePrice,
      participacionEmpresaPorcentaje: participation,
    });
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
