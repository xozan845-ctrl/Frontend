import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import VendorProductsComponent from './products.component';
import { VendorOffersStore } from '@domains/store-sales/public-api';
import { SeoService } from '@core/services/seo/seo.service';
import { VendorOffer } from '@domains/store-sales/public-api';
import { minimumResalePrice } from '@core/models/resale-pricing';

const offer: VendorOffer = {
  id: 'of-1',
  storeId: 't-1',
  productId: 'p-1',
  sku: 'SKU-001',
  productName: 'Teclado Mecánico',
  basePrice: 1000,
  salePrice: 1150,
  participacionEmpresaPorcentaje: null,
  stock: 10,
  status: 'activa',
  createdAt: '2026-10-21T00:00:00.000Z',
};

describe('VendorProductsComponent', () => {
  const offersSignal = signal<VendorOffer[]>([]);
  const total = signal(0);
  const page = signal(1);
  const pages = signal(1);
  const loading = signal(false);
  const loadingProducts = signal(false);
  const publishing = signal(false);
  const savingId = signal<string | null>(null);
  const error = signal<string | null>(null);
  const productsSignal = signal([
    {
      id: 'p-1',
      sku: 'SKU-001',
      name: 'Teclado Mecánico',
      basePrice: 1000,
      stock: 10,
      status: 'disponible',
    },
  ]);

  const store = {
    offers: offersSignal.asReadonly(),
    offersWithPricing: computed(() =>
      offersSignal().map((item) => ({
        ...item,
        minimumSalePrice: minimumResalePrice(item.basePrice),
      })),
    ),
    products: productsSignal.asReadonly(),
    publishableProducts: computed(() => productsSignal()),
    loadingProducts: loadingProducts.asReadonly(),
    publishing: publishing.asReadonly(),
    total: total.asReadonly(),
    page: page.asReadonly(),
    pages: pages.asReadonly(),
    loading: loading.asReadonly(),
    savingId: savingId.asReadonly(),
    error: error.asReadonly(),
    isFirstPage: () => page() <= 1,
    isLastPage: () => page() >= pages(),
    hasOffers: () => offersSignal().length > 0,
    loadPage: vi.fn(),
    loadProducts: vi.fn(() => Promise.resolve()),
    publish: vi.fn(() => Promise.resolve(true)),
    refresh: vi.fn(),
    updatePrice: vi.fn(),
    clearError: vi.fn(),
    reset: vi.fn(),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [VendorProductsComponent],
      providers: [
        provideRouter([]),
        { provide: VendorOffersStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(VendorProductsComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    offersSignal.set([]);
    productsSignal.set([
      {
        id: 'p-1',
        sku: 'SKU-001',
        name: 'Teclado Mecánico',
        basePrice: 1000,
        stock: 10,
        status: 'disponible',
      },
    ]);
    total.set(0);
    page.set(1);
    pages.set(1);
    loading.set(false);
    savingId.set(null);
    error.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar la primera página al entrar', async () => {
    await setup();

    expect(store.loadPage).toHaveBeenCalledWith(1);
  });

  it('debe mostrar la explicación visual del reparto automático con el ejemplo', async () => {
    const fixture = await setup();

    const explainer = fixture.nativeElement.querySelector(
      '[data-testid="participation-explainer"]',
    ) as HTMLElement;
    expect(explainer).not.toBeNull();
    expect(explainer.textContent).toContain('¿Cómo se reparte una venta?');
    expect(explainer.textContent).toContain('cálculo es automático');
    expect(explainer.textContent).toContain('Automático');

    const table = explainer.querySelector(
      '[data-testid="participation-example-table"]',
    ) as HTMLElement;
    for (const texto of [
      'Venta',
      'Precio base',
      'Margen de reventa',
      'Comisión plataforma (12 %)',
      'Participación empresarial (7 %)',
      'Empresario',
      'Tienda / vendedor',
      '1,150.00',
      '1,000.00',
      '150.00',
      '18.00',
      '10.50',
      '1,010.50',
      '121.50',
    ]) {
      expect(table.textContent).toContain(texto);
    }
    expect(explainer.querySelector('[data-testid="participation-example-bar"]')).not.toBeNull();
    expect(explainer.querySelectorAll('[data-testid="participation-example-total"]')).toHaveLength(
      2,
    );
  });

  it('debe indicar si la participación de la oferta es automática o manual', async () => {
    offersSignal.set([
      offer,
      { ...offer, id: 'of-2', productName: 'Mouse Gamer', participacionEmpresaPorcentaje: 25 },
    ]);
    total.set(2);
    const fixture = await setup();

    const modos = fixture.nativeElement.querySelectorAll(
      '[data-testid="offer-participation-mode"]',
    ) as NodeListOf<HTMLElement>;
    expect(modos).toHaveLength(2);
    expect(modos[0].textContent).toContain('Automático');
    expect(modos[1].textContent).toContain('Manual');
  });

  it('debe mostrar las ofertas con precios de reventa', async () => {
    offersSignal.set([offer]);
    total.set(1);
    const fixture = await setup();

    const rows = fixture.nativeElement.querySelectorAll('[data-testid="offer-row"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Teclado Mecánico');
    expect(rows[0].textContent).toContain('SKU-001');
    expect(
      fixture.nativeElement.querySelector('[data-testid="offer-sale-price"]').textContent,
    ).toContain('1,150.00');
  });

  it('debe guardar un precio de reventa válido', async () => {
    offersSignal.set([offer]);
    const fixture = await setup();

    const input = fixture.nativeElement.querySelector(
      '[data-testid="offer-sale-price-input"]',
    ) as HTMLInputElement;
    input.value = '1250';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.savePrice(offer);

    expect(store.updatePrice).toHaveBeenCalledWith({
      offerId: 'of-1',
      salePrice: 1250,
      participacionEmpresaPorcentaje: null,
    });
  });

  it('debe guardar una participación empresarial personalizada dentro del rango', async () => {
    offersSignal.set([offer]);
    const fixture = await setup();

    const input = fixture.nativeElement.querySelector(
      '[data-testid="offer-participation-input"]',
    ) as HTMLInputElement;
    input.value = '25';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.savePrice(offer);

    expect(store.updatePrice).toHaveBeenCalledWith({
      offerId: 'of-1',
      salePrice: 1150,
      participacionEmpresaPorcentaje: 25,
    });
  });

  it('no debe guardar una participación empresarial fuera de 7–35 %', async () => {
    offersSignal.set([offer]);
    const fixture = await setup();

    fixture.componentInstance.participationDrafts.set({ 'of-1': 36 });
    fixture.componentInstance.savePrice(offer);
    fixture.detectChanges();

    expect(store.updatePrice).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('[data-testid="offer-validation-error"]').textContent,
    ).toContain('7 y 35');
  });

  it('no debe guardar un precio por debajo del mínimo', async () => {
    offersSignal.set([offer]);
    const fixture = await setup();

    fixture.componentInstance.priceDrafts.set({ 'of-1': 1000 });
    fixture.componentInstance.savePrice(offer);
    fixture.detectChanges();

    expect(store.updatePrice).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('[data-testid="offer-validation-error"]').textContent,
    ).toContain('al menos');
  });

  it('debe navegar a la página anterior y siguiente', async () => {
    offersSignal.set([offer]);
    page.set(2);
    pages.set(3);
    const fixture = await setup();
    vi.mocked(store.loadPage).mockClear();

    fixture.componentInstance.previousPage();
    fixture.componentInstance.nextPage();

    expect(store.loadPage).toHaveBeenNthCalledWith(1, 1);
    expect(store.loadPage).toHaveBeenNthCalledWith(2, 3);
  });

  it('debe mostrar el estado de carga', async () => {
    loading.set(true);
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
  });

  it('debe mostrar el estado vacío con acceso a publicar oferta', async () => {
    const fixture = await setup();

    const empty = fixture.nativeElement.querySelector(
      '[data-testid="offers-empty"]',
    ) as HTMLElement;
    expect(empty).not.toBeNull();
    expect(empty.textContent).toContain(
      'Cuando el negocio registre y publique productos aparecerán aquí automáticamente',
    );
    const publishButton = empty.querySelector(
      '[data-testid="offers-empty-publish"]',
    ) as HTMLButtonElement;
    expect(publishButton).not.toBeNull();
    publishButton.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="offer-publish-panel"]'),
    ).not.toBeNull();
  });

  it('debe publicar una oferta desde la página de ofertas', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="open-publish-offer"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    const productSelect = host.querySelector(
      '[data-testid="offer-publish-product"]',
    ) as HTMLSelectElement;
    expect(productSelect).not.toBeNull();
    productSelect.value = 'p-1';
    productSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const priceInput = host.querySelector(
      '[data-testid="offer-publish-price"]',
    ) as HTMLInputElement;
    expect(priceInput.value).toBe('1150');

    (host.querySelector('[data-testid="offer-publish-submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(store.publish).toHaveBeenCalledWith('p-1', 1150);
    expect(fixture.componentInstance.showPublishForm()).toBe(false);
  });

  it('debe indicar cuando no hay productos con stock para publicar', async () => {
    productsSignal.set([]);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="open-publish-offer"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="offer-publish-empty-products"]')).not.toBeNull();
  });

  it('debe mostrar el error y reintentar', async () => {
    error.set('No se pudieron cargar tus ofertas.');
    const fixture = await setup();

    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar tus ofertas.');
    fixture.componentInstance.refresh();

    expect(store.refresh).toHaveBeenCalled();
  });
});
