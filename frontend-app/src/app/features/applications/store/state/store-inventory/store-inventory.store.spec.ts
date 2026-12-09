import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import { VENDOR_OFFER_REPOSITORY } from '@domains/store-sales/public-api';
import { StoreInventoryStore } from './store-inventory.store';

const OFFER = {
  id: 'of-1',
  storeId: 't-1',
  productId: 'p-1',
  sku: 'SKU-1',
  productName: 'Café',
  margin: 20,
  basePrice: 100,
  salePrice: 120,
  stock: 10,
  status: 'activa',
  createdAt: '2026-12-09T00:00:00.000Z',
};
const PRODUCT = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Café',
  description: '',
  category: 'Bebidas',
  basePrice: 100,
  stock: 10,
  status: 'disponible',
  operationalStatus: 'activo',
  cost: 50,
  brand: '',
  barcode: '',
  unit: 'Unidad',
  allowFractions: false,
  purchaseUnit: '',
  contentAmount: 0,
  contentUnit: '',
  priceType: 'fijo',
  costType: 'fijo',
  minStock: 0,
  maxStock: null,
  warrantyMonths: null,
  isRawMaterial: false,
  location: '',
  createdAt: '2026-12-09T00:00:00.000Z',
  updatedAt: '2026-12-09T00:00:00.000Z',
};

describe('StoreInventoryStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const offersRepo = {
    listOffers: vi.fn(() => of({ items: [OFFER], total: 1, page: 1, limit: 100, pages: 1 })),
    updateMargin: vi.fn(() => of({ ...OFFER, margin: 30, salePrice: 130 })),
    publishOffer: vi.fn(() => of({ ...OFFER, id: 'of-2' })),
  };
  const catalogRepo = {
    list: vi.fn(() => of({ items: [PRODUCT], total: 1, page: 1, limit: 100, pages: 1 })),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        StoreInventoryStore,
        { provide: VENDOR_OFFER_REPOSITORY, useValue: offersRepo },
        { provide: CATALOG_PRODUCT_REPOSITORY, useValue: catalogRepo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(StoreInventoryStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar ofertas y productos', async () => {
    const store = setup();
    await store.load();

    expect(store.offers()).toHaveLength(1);
    expect(store.products()).toHaveLength(1);
    expect(store.totalStock()).toBe(10);
    expect(store.activeOffers()).toBe(1);
  });

  it('debe publicar ofertas y actualizar margen', async () => {
    const store = setup();
    await store.load();

    expect(await store.publish('p-1', 15)).toBe(true);
    expect(store.offers()).toHaveLength(2);

    expect(await store.updateMargin('of-1', 30)).toBe(true);
    expect(store.offers().find((offer) => offer.id === 'of-1')?.margin).toBe(30);
  });

  it('debe reportar errores', async () => {
    offersRepo.listOffers.mockReturnValueOnce(throwError(() => new Error('sin tienda')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin tienda');

    offersRepo.publishOffer.mockReturnValueOnce(throwError(() => new Error('falló publicar')));
    expect(await store.publish('p-1', 10)).toBe(false);

    offersRepo.updateMargin.mockReturnValueOnce(throwError(() => new Error('falló margen')));
    expect(await store.updateMargin('of-1', 10)).toBe(false);
  });
});
