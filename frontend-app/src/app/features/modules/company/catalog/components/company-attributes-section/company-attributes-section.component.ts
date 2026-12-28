import { Component, computed, input, output } from '@angular/core';
import type { CatalogProduct } from '@domains/catalog/public-api';
import type {
  CompanyAttributeField,
  CompanyAttributeSchema,
  CompanyAttributeValues,
} from '@domains/company-catalog/public-api';

/** Esquemas de atributos por categoría y edición de valores del producto. */
@Component({
  selector: 'app-company-attributes-section',
  standalone: true,
  templateUrl: './company-attributes-section.component.html',
  styleUrl: './company-attributes-section.component.css',
})
export default class CompanyAttributesSectionComponent {
  readonly schemas = input<readonly CompanyAttributeSchema[]>([]);
  readonly products = input<readonly CatalogProduct[]>([]);
  readonly selectedProductId = input<string | null>(null);
  readonly selectedSchema = input<CompanyAttributeSchema | null>(null);
  readonly values = input<CompanyAttributeValues>({});
  readonly loading = input(false);
  readonly savingValues = input(false);
  readonly error = input<string | null>(null);
  readonly valuesError = input<string | null>(null);
  readonly valuesSaved = input(false);

  readonly createSchema = output<void>();
  readonly selectProduct = output<string>();
  readonly valueChange = output<{ key: string; value: string | number | boolean }>();
  readonly saveValues = output<void>();

  readonly selectedProduct = computed(
    () => this.products().find((product) => product.id === this.selectedProductId()) ?? null,
  );

  readonly fieldsWithValues = computed<
    Array<CompanyAttributeField & { value: string | number | boolean }>
  >(() => {
    const values = this.values();
    return (this.selectedSchema()?.fields ?? []).map((field) => ({
      ...field,
      value: values[field.key] ?? (field.type === 'boolean' ? false : ''),
    }));
  });
}
