import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { StoreInventoryStore } from '../../state/store-inventory/store-inventory.store';
import StoreInventoryComponent from './store-inventory.component';

describe('StoreInventoryComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    offers: signal([
      {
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
        createdAt: '',
      },
    ]),
    products: signal([{ id: 'p-1', name: 'Café', sku: 'SKU-1' }]),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    totalStock: signal(10),
    activeOffers: signal(1),
    load: vi.fn(),
    publish: vi.fn(() => Promise.resolve(true)),
    updateMargin: vi.fn(() => Promise.resolve(true)),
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

    expect(store.publish).toHaveBeenCalledWith('p-1', 15);
  });

  it('debe guardar el margen de una oferta', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-inventory-save-of-1"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.updateMargin).toHaveBeenCalledWith('of-1', 20);
  });
});
