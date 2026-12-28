import { Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { CatalogProduct } from '@domains/catalog/public-api';
import type {
  CompanyLocation,
  CompanyLocationStock,
  CompanyTransferFormValue,
} from '@domains/company-catalog/public-api';

/** Ubicaciones, stock por ubicación y transferencias. */
@Component({
  selector: 'app-company-locations-section',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './company-locations-section.component.html',
  styleUrl: './company-locations-section.component.css',
})
export default class CompanyLocationsSectionComponent {
  readonly locations = input<readonly CompanyLocation[]>([]);
  readonly selectedLocationId = input<string | null>(null);
  readonly stock = input<readonly CompanyLocationStock[]>([]);
  readonly products = input<readonly CatalogProduct[]>([]);
  readonly loading = input(false);
  readonly stockLoading = input(false);
  readonly savingLocation = input(false);
  readonly savingStock = input(false);
  readonly transferring = input(false);
  readonly error = input<string | null>(null);
  readonly stockError = input<string | null>(null);
  readonly transferError = input<string | null>(null);
  readonly transferSaved = input(false);

  readonly createLocation = output<void>();
  readonly editLocation = output<CompanyLocation>();
  readonly selectLocation = output<CompanyLocation>();
  readonly setStock = output<{ itemId: string; stock: number }>();
  readonly transfer = output<CompanyTransferFormValue>();

  private readonly fb = inject(FormBuilder);

  readonly transferForm = this.fb.nonNullable.group({
    itemId: ['', [Validators.required]],
    originId: ['', [Validators.required]],
    destinationId: ['', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]],
  });

  submitTransfer(): void {
    if (this.transferForm.invalid || this.transferring()) {
      this.transferForm.markAllAsTouched();
      return;
    }
    const raw = this.transferForm.getRawValue();
    this.transfer.emit({
      itemId: raw.itemId,
      originId: raw.originId,
      destinationId: raw.destinationId,
      quantity: Number(raw.quantity),
    });
  }
}
