import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import {
  bindAutoCode,
  generateLowerCode,
} from '@core/services/code-generation/code-generation.functions';
import type {
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '@domains/company-catalog/public-api';

/** Modal de alta/edición de listas de precio. */
@Component({
  selector: 'app-company-price-list-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-price-list-modal.component.html',
})
export class CompanyPriceListModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanyPriceList | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyPriceListFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    code: [
      '',
      [
        Validators.required,
        Validators.pattern(/^[a-z][a-z0-9_-]{1,39}$/),
        Validators.maxLength(40),
      ],
    ],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(240)]],
    currency: ['NIO', [Validators.required, Validators.pattern(/^[A-Za-z]{3}$/)]],
    segmentCode: ['', [Validators.maxLength(40)]],
    isDefault: [false],
    active: [true],
  });

  private readonly autoCode = bindAutoCode({
    triggers: [this.form.controls.name],
    code: this.form.controls.code,
    generate: () => generateLowerCode(this.form.controls.name.value, 40),
    isEnabled: () => !this.isEdit(),
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    this.form.reset({
      code: item?.code ?? '',
      name: item?.name ?? '',
      description: item?.description ?? '',
      currency: item?.currency ?? 'NIO',
      segmentCode: item?.segmentCode ?? '',
      isDefault: item?.isDefault ?? false,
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
      code: raw.code.trim().toLowerCase(),
      name: raw.name.trim(),
      description: raw.description.trim(),
      currency: raw.currency.trim().toUpperCase(),
      segmentCode: raw.segmentCode.trim(),
      isDefault: raw.isDefault,
      active: raw.active,
    });
  }
}
