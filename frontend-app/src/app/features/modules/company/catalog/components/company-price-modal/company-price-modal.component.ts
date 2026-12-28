import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import type {
  CompanyCatalogRow,
  CompanyPriceItem,
  CompanyPriceItemFormValue,
} from '@domains/company-catalog/public-api';
import { centsToPriceInput } from '@domains/company-catalog/public-api';

/** Modal de alta/edición de precios de una lista. */
@Component({
  selector: 'app-company-price-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-price-modal.component.html',
  styleUrl: './company-price-modal.component.css',
})
export class CompanyPriceModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanyPriceItem | null>(null);
  readonly products = input<readonly CompanyCatalogRow[]>([]);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyPriceItemFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    itemId: ['', [Validators.required]],
    fromQuantity: [1, [Validators.required, Validators.min(1)]],
    toQuantity: [''],
    price: ['', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    this.form.reset({
      itemId: item?.itemId ?? '',
      fromQuantity: item?.fromQuantity ?? 1,
      toQuantity:
        item?.toQuantity === null || item?.toQuantity === undefined ? '' : String(item.toQuantity),
      price: item ? centsToPriceInput(item.priceCents) : '',
    });
  });

  close(): void {
    if (this.saving()) return;
    this.dismiss.emit();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const rawTo: unknown = raw.toQuantity;
    const toQuantity =
      typeof rawTo === 'number' ? rawTo : String(rawTo ?? '').trim() ? Number(rawTo) : null;
    this.save.emit({
      itemId: raw.itemId.trim(),
      fromQuantity: Number(raw.fromQuantity),
      toQuantity,
      price: raw.price.trim(),
    });
  }
}
