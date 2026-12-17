import { Component, HostListener, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import {
  bindAutoCode,
  generateSkuCode,
} from '@core/services/code-generation/code-generation.functions';
import type { CreateStoreProductDraft } from '../../models/store-wizard.model';

/**
 * Alta/edición de un producto inicial del onboarding. Presentacional: recibe
 * el producto a editar (o `null`) y emite el borrador validado.
 */
@Component({
  selector: 'app-create-store-product-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './create-store-product-modal.component.html',
})
export class CreateStoreProductModalComponent {
  readonly open = input(false);
  readonly product = input<CreateStoreProductDraft | null>(null);
  readonly save = output<CreateStoreProductDraft>();
  readonly closed = output<void>();

  readonly isEditing = computed(() => this.product() !== null);

  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    sku: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{2,32}$/)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    category: [''],
    basePrice: ['', [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    margin: [15, [Validators.min(0), Validators.max(90)]],
  });

  private readonly autoCode = bindAutoCode({
    triggers: [this.form.controls.name],
    code: this.form.controls.sku,
    generate: () => generateSkuCode(this.form.controls.name.value, 32),
    isEnabled: () => !this.isEditing(),
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const product = this.product();
    this.form.reset({
      sku: product?.sku ?? '',
      name: product?.name ?? '',
      description: product?.description ?? '',
      category: product?.category ?? '',
      basePrice: product?.basePrice ?? '',
      stock: product?.stock ?? 0,
      margin: product?.margin ?? 15,
    });
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.closed.emit();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.save.emit({
      sku: value.sku.trim(),
      name: value.name.trim(),
      description: value.description.trim(),
      category: value.category.trim(),
      basePrice: value.basePrice.trim(),
      stock: Number(value.stock),
      margin: Number(value.margin),
    });
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }
}
