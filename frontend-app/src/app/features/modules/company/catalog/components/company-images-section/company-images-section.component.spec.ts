import { ComponentFixture, TestBed } from '@angular/core/testing';
import CompanyImagesSectionComponent from './company-images-section.component';
import type { CatalogProduct, CatalogProductImage } from '@domains/catalog/public-api';

const PRODUCT: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Producto',
  description: '',
  category: 'Electronics',
  basePrice: 100,
  stock: 10,
  status: 'disponible',
  operationalStatus: 'activo',
  cost: 50,
  brand: '',
  barcode: '',
  unit: 'Unidad (u)',
  allowFractions: false,
  purchaseUnit: 'Igual que la de venta',
  contentAmount: 0,
  contentUnit: 'Sin contenido',
  priceType: 'fijo',
  costType: 'fijo',
  minStock: 0,
  maxStock: null,
  warrantyMonths: null,
  isRawMaterial: false,
  location: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const IMAGE: CatalogProductImage = {
  id: 'img-1',
  objectId: 'obj-1',
  order: 0,
  isMain: true,
  url: '/storage/public/objetos/obj-1',
};

describe('CompanyImagesSectionComponent', () => {
  let fixture: ComponentFixture<CompanyImagesSectionComponent>;

  const setup = () => {
    TestBed.configureTestingModule({ imports: [CompanyImagesSectionComponent] });
    fixture = TestBed.createComponent(CompanyImagesSectionComponent);
    fixture.componentRef.setInput('products', [PRODUCT]);
    fixture.componentRef.setInput('selectedProductId', 'p-1');
    fixture.componentRef.setInput('images', [IMAGE]);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe mostrar las imágenes del producto', () => {
    const fixture = setup();

    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="product-image-card"]'),
    ).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Principal');
  });

  it('debe emitir selección, subida y eliminación', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const selected: string[] = [];
    const uploaded: File[] = [];
    const removed: CatalogProductImage[] = [];

    component.selectProduct.subscribe((value) => selected.push(value));
    component.upload.subscribe((file) => uploaded.push(file));
    component.remove.subscribe((image) => removed.push(image));

    const select = fixture.nativeElement.querySelector(
      '[data-testid="image-product"]',
    ) as HTMLSelectElement;
    select.value = 'p-1';
    select.dispatchEvent(new Event('change'));

    const fileInput = fixture.nativeElement.querySelector(
      '[data-testid="image-file"]',
    ) as HTMLInputElement;
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="upload-image"]').click();

    fixture.nativeElement.querySelector('[data-testid="delete-product-image"]').click();

    expect(selected).toEqual(['p-1']);
    expect(uploaded).toEqual([file]);
    expect(removed).toEqual([IMAGE]);
  });
});
