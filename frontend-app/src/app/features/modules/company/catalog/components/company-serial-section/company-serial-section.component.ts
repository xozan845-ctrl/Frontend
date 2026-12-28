import { Component, computed, input, output } from '@angular/core';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import type { CatalogProduct } from '@domains/catalog/public-api';
import type { CompanySerialUnit, CompanySerialUnitView } from '@domains/company-catalog/public-api';

/** Series y serialización del producto seleccionado. */
@Component({
  selector: 'app-company-serial-section',
  standalone: true,
  imports: [AppDatePipe],
  templateUrl: './company-serial-section.component.html',
  styleUrl: './company-serial-section.component.css',
})
export default class CompanySerialSectionComponent {
  readonly products = input<readonly CatalogProduct[]>([]);
  readonly selectedProductId = input<string | null>(null);
  readonly unitRows = input<readonly CompanySerialUnitView[]>([]);
  readonly serializationEnabled = input(false);
  readonly loading = input(false);
  readonly savingSerialization = input(false);
  readonly error = input<string | null>(null);

  readonly selectProduct = output<string>();
  readonly toggleSerialization = output<boolean>();
  readonly create = output<void>();
  readonly edit = output<CompanySerialUnit>();

  readonly selectedProduct = computed(
    () => this.products().find((product) => product.id === this.selectedProductId()) ?? null,
  );
}
