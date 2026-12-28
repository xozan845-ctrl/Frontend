import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import {
  bindAutoCode,
  generateSkuCode,
} from '@core/services/code-generation/code-generation.functions';
import type {
  CompanyCoupon,
  CompanyCouponFormValue,
  CompanyCouponType,
} from '@domains/company-catalog/public-api';
import { centsToPriceInput } from '@domains/company-catalog/public-api';

/** Los inputs `type="number"` entregan `number` al control, aunque se inicialice con `''`. */
function optionalWholeNumber(value: unknown): number | null {
  const text = String(value ?? '').trim();
  return text ? Number(text) : null;
}

/** Modal de alta/edición de cupones. */
@Component({
  selector: 'app-company-coupon-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-coupon-modal.component.html',
  styleUrl: './company-coupon-modal.component.css',
})
export class CompanyCouponModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanyCoupon | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyCouponFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    code: [
      '',
      [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{2,40}$/), Validators.maxLength(40)],
    ],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    type: ['porcentaje' as CompanyCouponType, [Validators.required]],
    value: ['', [Validators.required]],
    minPurchase: ['', [Validators.pattern(/^\d*(\.\d{0,2})?$/)]],
    maxDiscount: ['', [Validators.pattern(/^\d*(\.\d{0,2})?$/)]],
    maxUses: ['', [Validators.pattern(/^\d*$/)]],
    from: ['', [Validators.required]],
    to: ['', [Validators.required]],
    active: [true],
  });

  private readonly autoCode = bindAutoCode({
    triggers: [this.form.controls.name],
    code: this.form.controls.code,
    generate: () => generateSkuCode(this.form.controls.name.value, 40),
    isEnabled: () => !this.isEdit(),
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    const today = new Date().toISOString().slice(0, 10);
    this.form.reset({
      code: item?.code ?? '',
      name: item?.name ?? '',
      type: item?.type ?? 'porcentaje',
      value:
        item === null
          ? ''
          : item.type === 'porcentaje'
            ? String(item.value)
            : centsToPriceInput(item.value),
      minPurchase: item ? centsToPriceInput(item.minPurchaseCents) : '',
      maxDiscount:
        item?.maxDiscountCents === null || item?.maxDiscountCents === undefined
          ? ''
          : centsToPriceInput(item.maxDiscountCents),
      maxUses: item?.maxUses === null || item?.maxUses === undefined ? '' : String(item.maxUses),
      from: item?.from ?? today,
      to: item?.to ?? today,
      active: item?.active ?? true,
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
    this.save.emit({
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      type: raw.type,
      value: raw.value.trim(),
      minPurchase: raw.minPurchase.trim(),
      maxDiscount: raw.maxDiscount.trim(),
      maxUses: optionalWholeNumber(raw.maxUses),
      from: raw.from,
      to: raw.to,
      active: raw.active,
    });
  }
}
