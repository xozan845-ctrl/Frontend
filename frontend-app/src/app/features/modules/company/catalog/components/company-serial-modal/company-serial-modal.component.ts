import { Component, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import type {
  CompanySerialStatus,
  CompanySerialUnit,
  CompanySerialUnitFormValue,
} from '@domains/company-catalog/public-api';

/** Modal de alta/edición de unidades serializadas. */
@Component({
  selector: 'app-company-serial-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-serial-modal.component.html',
  styleUrl: './company-serial-modal.component.css',
})
export class CompanySerialModalComponent {
  readonly open = input(false);
  readonly mode = input<'create' | 'edit'>('create');
  readonly item = input<CompanySerialUnit | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanySerialUnitFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);
  readonly isEdit = computed(() => this.mode() === 'edit');

  readonly form = this.fb.nonNullable.group({
    serial: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{2,80}$/)]],
    imei: ['', [Validators.pattern(/^\d{0,16}$/)]],
    locationId: [''],
    status: ['disponible' as CompanySerialStatus, [Validators.required]],
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    this.form.reset({
      serial: item?.serial ?? '',
      imei: item?.imei ?? '',
      locationId: item?.locationId ?? '',
      status: item?.status ?? 'disponible',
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
      serial: raw.serial.trim(),
      imei: raw.imei.trim(),
      locationId: raw.locationId.trim(),
      status: raw.status,
    });
  }
}
