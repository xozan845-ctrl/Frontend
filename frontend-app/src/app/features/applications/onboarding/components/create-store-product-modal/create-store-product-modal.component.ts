import { Component, HostListener, computed, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import {
  bindAutoCode,
  generateSkuCode,
} from '@core/services/code-generation/code-generation.functions';
import type { CreateStoreProductDraft } from '../../models/store-wizard.model';
import { minimumResalePrice } from '@core/models/resale-pricing';

/**
 * Alta/edición de un producto inicial del onboarding. Presentacional: recibe
 * el producto a editar (o `null`) y emite el borrador validado.
 */
@Component({
  selector: 'app-create-store-product-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './create-store-product-modal.component.html',
  styleUrl: './create-store-product-modal.component.css',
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
    salePrice: [0, [Validators.required, Validators.min(0)]],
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
      salePrice: product?.salePrice ?? 0,
    });
    this.updateSalePriceMinimum();
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.closed.emit();
  }

  submit(): void {
    this.updateSalePriceMinimum();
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
      salePrice: Number(value.salePrice),
    });
  }

  minimumSalePrice(): number {
    return minimumResalePrice(this.form.controls.basePrice.value);
  }

  refreshSuggestedSalePrice(): void {
    this.updateSalePriceMinimum();
    this.form.controls.salePrice.setValue(this.minimumSalePrice());
  }

  private updateSalePriceMinimum(): void {
    this.form.controls.salePrice.setValidators([
      Validators.required,
      Validators.min(this.minimumSalePrice()),
    ]);
    this.form.controls.salePrice.updateValueAndValidity({ emitEvent: false });
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }
}
