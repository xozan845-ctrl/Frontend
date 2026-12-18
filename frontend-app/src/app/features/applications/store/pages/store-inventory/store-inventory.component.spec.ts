import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { StoreInventoryStore } from '../../state/store-inventory/store-inventory.store';
import StoreInventoryComponent from './store-inventory.component';
import { minimumResalePrice } from '@core/models/resale-pricing';

describe('StoreInventoryComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const inventoryOffers = signal([
    {
      id: 'of-1',
      storeId: 't-1',
      productId: 'p-1',
      sku: 'SKU-1',
      productName: 'Café',
      basePrice: 100,
      salePrice: 120,
      stock: 10,
      status: 'activa',
      createdAt: '',
    },
  ]);
  const store = {
    offers: inventoryOffers,
    offersWithPricing: computed(() =>
      inventoryOffers().map((offer) => ({
        ...offer,
        minimumSalePrice: minimumResalePrice(offer.basePrice),
      })),
    ),
    products: signal([{ id: 'p-1', name: 'Café', sku: 'SKU-1', basePrice: 100 }]),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    totalStock: signal(10),
    activeOffers: signal(1),
    load: vi.fn(),
    publish: vi.fn(() => Promise.resolve(true)),
    updatePrice: vi.fn(() => Promise.resolve(true)),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [StoreInventoryComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: StoreInventoryStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StoreInventoryComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe listar ofertas y publicar una nueva', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="store-inventory-page"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="store-inventory-row"]').length).toBe(1);
    expect(host.querySelector('[data-testid="store-inventory-kpi-stock"]')?.textContent).toContain(
      '10',
    );

    (host.querySelector('[data-testid="store-inventory-product"]') as HTMLSelectElement).value =
      'p-1';
    (
      host.querySelector('[data-testid="store-inventory-product"]') as HTMLSelectElement
    ).dispatchEvent(new Event('change'));
    (host.querySelector('[data-testid="store-inventory-publish"]') as HTMLButtonElement).click();
    await Promise.resolve();

    expect(store.publish).toHaveBeenCalledWith('p-1', 115);
  });

  it('debe guardar el precio de reventa de una oferta', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-inventory-save-of-1"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.updatePrice).toHaveBeenCalledWith('of-1', 120);
  });
});
