import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_IMAGE_REPOSITORY } from '../../repositories/company-image.repository';
import type { CompanyImageRepository } from '../../repositories/company-image.repository';
import { CompanyImageStore, COMPANY_IMAGE_MAX } from './company-image.store';
import type { CatalogProduct, CatalogProductImage } from '../../../catalog/public-api';

const IMAGE: CatalogProductImage = {
  id: 'img-1',
  objectId: 'obj-1',
  order: 0,
  isMain: true,
  url: '/storage/public/objetos/obj-1',
};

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
  images: [IMAGE],
};

describe('CompanyImageStore', () => {
  let repo: CompanyImageRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      upload: vi.fn(() => of({ ...IMAGE, id: 'img-2' })),
      remove: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyImageStore,
        { provide: COMPANY_IMAGE_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyImageStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe seleccionar el producto y exponer sus imágenes', () => {
    const store = setup();
    store.selectProduct(PRODUCT);
    expect(store.selectedProductId()).toBe('p-1');
    expect(store.images()).toEqual([IMAGE]);
    expect(store.canUpload()).toBe(true);
  });

  it('debe subir y eliminar imágenes', async () => {
    const store = setup();
    store.selectProduct({ ...PRODUCT, images: [] });
    const file = new File(['x'], 'foto.png', { type: 'image/png' });

    store.upload(file);
    await vi.waitFor(() => expect(store.images()).toHaveLength(1));
    expect(repo.upload).toHaveBeenCalledWith('p-1', file, 0);

    store.remove('img-2');
    await vi.waitFor(() => expect(store.images()).toHaveLength(0));
    expect(repo.remove).toHaveBeenCalledWith('p-1', 'img-2');
  });

  it('debe exigir producto y respetar el máximo de imágenes', () => {
    const store = setup();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    store.upload(file);
    expect(store.error()).toBe('Selecciona un producto.');

    store.selectProduct({
      ...PRODUCT,
      images: Array.from({ length: COMPANY_IMAGE_MAX }, (_, index) => ({
        ...IMAGE,
        id: `img-${index}`,
      })),
    });
    store.upload(file);
    expect(store.error()).toContain('hasta 3 imágenes');
    expect(repo.upload).not.toHaveBeenCalled();
  });

  it('debe reportar errores de subida y borrado', async () => {
    const store = setup();
    store.selectProduct({ ...PRODUCT, images: [] });
    const file = new File(['x'], 'foto.png', { type: 'image/png' });

    vi.mocked(repo.upload).mockReturnValueOnce(throwError(() => new Error('falló subir')));
    store.upload(file);
    await vi.waitFor(() => expect(store.error()).toBe('falló subir'));

    vi.mocked(repo.remove).mockReturnValueOnce(throwError(() => new Error('falló borrar')));
    store.remove('img-1');
    await vi.waitFor(() => expect(store.error()).toBe('falló borrar'));
  });

  it('debe limpiar la selección y reportar el máximo', () => {
    const store = setup();
    store.clearProduct();
    expect(store.selectedProductId()).toBeNull();
    expect(store.images()).toEqual([]);

    const { images: _images, ...withoutImages } = PRODUCT;
    store.selectProduct(withoutImages);
    expect(store.images()).toEqual([]);

    store.selectProduct({
      ...PRODUCT,
      images: Array.from({ length: COMPANY_IMAGE_MAX }, (_, index) => ({
        ...IMAGE,
        id: `img-${index}`,
      })),
    });
    expect(store.imageCount()).toBe(COMPANY_IMAGE_MAX);
    expect(store.hasImages()).toBe(true);
    expect(store.canUpload()).toBe(false);
  });

  it('debe ignorar el borrado sin producto seleccionado', () => {
    const store = setup();
    store.remove('img-1');
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it('debe usar mensajes por defecto cuando el error no trae texto', async () => {
    const store = setup();
    store.selectProduct({ ...PRODUCT, images: [] });
    const file = new File(['x'], 'foto.png', { type: 'image/png' });

    vi.mocked(repo.upload).mockReturnValueOnce(throwError(() => new Error('')));
    store.upload(file);
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo subir la imagen.'));

    vi.mocked(repo.remove).mockReturnValueOnce(throwError(() => new Error('')));
    store.remove('img-1');
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo eliminar la imagen.'));
  });
});
