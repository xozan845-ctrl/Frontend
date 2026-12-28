import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import {
  bindAutoCode,
  generateSkuCode,
} from '@core/services/code-generation/code-generation.functions';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationType,
} from '@domains/company-catalog/public-api';

/** Modal de alta/edición de ubicaciones. */
@Component({
  selector: 'app-company-location-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-location-modal.component.html',
  styleUrl: './company-location-modal.component.css',
})
export class CompanyLocationModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanyLocation | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyLocationFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    code: [
      '',
      [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{2,40}$/), Validators.maxLength(40)],
    ],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    type: ['bodega' as CompanyLocationType, [Validators.required]],
    address: ['', [Validators.maxLength(240)]],
    isDefault: [false],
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
    this.form.reset({
      code: item?.code ?? '',
      name: item?.name ?? '',
      type: item?.type ?? 'bodega',
      address: item?.address ?? '',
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
      code: raw.code.trim(),
      name: raw.name.trim(),
      type: raw.type,
      address: raw.address.trim(),
      isDefault: raw.isDefault,
      active: raw.active,
    });
  }
}
