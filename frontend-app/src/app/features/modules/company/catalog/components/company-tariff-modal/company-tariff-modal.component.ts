import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import type { CompanyTariff, CompanyTariffFormValue } from '@domains/company-catalog/public-api';
import { centsToPriceInput } from '@domains/company-catalog/public-api';

/** Modal de alta/edición de tarifas por fecha. */
@Component({
  selector: 'app-company-tariff-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-tariff-modal.component.html',
})
export class CompanyTariffModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanyTariff | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyTariffFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    from: ['', [Validators.required]],
    to: ['', [Validators.required]],
    price: ['', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    const today = new Date().toISOString().slice(0, 10);
    this.form.reset({
      from: item?.from ?? today,
      to: item?.to ?? today,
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
    this.save.emit({ from: raw.from, to: raw.to, price: raw.price.trim() });
  }
}
