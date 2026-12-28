import { Component, computed, input, output, signal } from '@angular/core';
import type { CatalogProduct, CatalogProductImage } from '@domains/catalog/public-api';

/** Imágenes del producto seleccionado. */
@Component({
  selector: 'app-company-images-section',
  standalone: true,
  templateUrl: './company-images-section.component.html',
  styleUrl: './company-images-section.component.css',
})
export default class CompanyImagesSectionComponent {
  readonly products = input<readonly CatalogProduct[]>([]);
  readonly selectedProductId = input<string | null>(null);
  readonly images = input<readonly CatalogProductImage[]>([]);
  readonly uploading = input(false);
  readonly saving = input(false);
  readonly error = input<string | null>(null);
  readonly canUpload = input(true);

  readonly selectProduct = output<string>();
  readonly upload = output<File>();
  readonly remove = output<CatalogProductImage>();

  readonly selectedFile = signal<File | null>(null);
  readonly hasSelectedFile = computed(() => this.selectedFile() !== null);

  readonly selectedProduct = computed(
    () => this.products().find((product) => product.id === this.selectedProductId()) ?? null,
  );

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  uploadSelected(): void {
    const file = this.selectedFile();
    if (file) this.upload.emit(file);
  }
}
