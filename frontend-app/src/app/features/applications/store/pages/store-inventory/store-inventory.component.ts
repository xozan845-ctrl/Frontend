import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import { StoreInventoryStore } from '../../state/store-inventory/store-inventory.store';

/** Inventario y ofertas de la tienda del vendedor (ADR-27/7). */
@Component({
  selector: 'app-store-inventory',
  standalone: true,
  imports: [ReactiveFormsModule, AppCurrencyPipe],
  templateUrl: './store-inventory.component.html',
})
export default class StoreInventoryComponent {
  readonly store = inject(StoreInventoryStore);
  readonly salePrices = signal<Record<string, number>>({});
  readonly salePriceErrors = signal<Record<string, string>>({});

  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Inventario — Tienda',
    'Publica productos del catálogo y define el precio de reventa de tu tienda.',
  );

  readonly publishForm = this.fb.nonNullable.group({
    itemId: ['', Validators.required],
    salePrice: [0, [Validators.required, Validators.min(0)]],
  });

  private readonly load = this.store.load();

  minimumPrice(basePrice: number): number {
    return minimumResalePrice(basePrice);
  }

  publishMinimumPrice(): number {
    const product = this.store
      .products()
      .find((item) => item.id === this.publishForm.controls.itemId.value);
    return product ? minimumResalePrice(product.basePrice) : 0;
  }

  selectProduct(): void {
    const product = this.store
      .products()
      .find((item) => item.id === this.publishForm.controls.itemId.value);
    const salePrice = this.publishForm.controls.salePrice;
    const minimum = product ? minimumResalePrice(product.basePrice) : 0;
    salePrice.setValidators([Validators.required, Validators.min(minimum)]);
    salePrice.setValue(minimum);
    salePrice.updateValueAndValidity({ emitEvent: false });
  }

  setSalePrice(offerId: string, event: Event): void {
    const salePrice = Number((event.target as HTMLInputElement).value);
    this.salePrices.update((values) => ({ ...values, [offerId]: salePrice }));
    const offer = this.store.offers().find((item) => item.id === offerId);
    const minimum = offer ? minimumResalePrice(offer.basePrice) : 0;
    this.salePriceErrors.update((errors) => {
      const next = { ...errors };
      if (!Number.isFinite(salePrice) || salePrice < minimum) {
        next[offerId] = `El precio debe ser al menos ${minimum.toFixed(2)}.`;
      } else {
        delete next[offerId];
      }
      return next;
    });
  }

  async publish(): Promise<void> {
    if (this.publishForm.invalid) {
      this.publishForm.markAllAsTouched();
      return;
    }
    const value = this.publishForm.getRawValue();
    const ok = await this.store.publish(value.itemId, Number(value.salePrice));
    if (ok) this.publishForm.reset({ itemId: '', salePrice: 0 });
  }

  async savePrice(offerId: string, basePrice: number, fallback: number): Promise<void> {
    const salePrice = this.salePrices()[offerId] ?? fallback;
    const minimum = minimumResalePrice(basePrice);
    if (!Number.isFinite(salePrice) || salePrice < minimum) {
      this.salePriceErrors.update((errors) => ({
        ...errors,
        [offerId]: `El precio debe ser al menos ${minimum.toFixed(2)}.`,
      }));
      return;
    }
    this.salePriceErrors.update((errors) => {
      const next = { ...errors };
      delete next[offerId];
      return next;
    });
    await this.store.updatePrice(offerId, salePrice);
  }
}
