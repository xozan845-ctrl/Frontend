import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoPage } from '@core/services/seo/seo.service';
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
  readonly margins = signal<Record<string, number>>({});

  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Inventario — Tienda',
    'Publica productos del catálogo como ofertas y ajusta su margen.',
  );

  readonly publishForm = this.fb.nonNullable.group({
    itemId: ['', Validators.required],
    margin: [15, [Validators.required, Validators.min(0), Validators.max(90)]],
  });

  private readonly load = this.store.load();

  setMargin(offerId: string, event: Event): void {
    const margin = Math.min(
      90,
      Math.max(0, Math.round(Number((event.target as HTMLInputElement).value))),
    );
    this.margins.update((values) => ({ ...values, [offerId]: margin }));
  }

  marginFor(offerId: string, fallback: number): number {
    return this.margins()[offerId] ?? fallback;
  }

  async publish(): Promise<void> {
    if (this.publishForm.invalid) {
      this.publishForm.markAllAsTouched();
      return;
    }
    const value = this.publishForm.getRawValue();
    const ok = await this.store.publish(value.itemId, Number(value.margin));
    if (ok) this.publishForm.reset({ itemId: '', margin: 15 });
  }

  async saveMargin(offerId: string, fallback: number): Promise<void> {
    await this.store.updateMargin(offerId, this.marginFor(offerId, fallback));
  }
}
