import { signal } from '@angular/core';
import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import CompanyStoresComponent from './company-stores.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { SeoService } from '@core/services/seo/seo.service';
import type { CompanyStore } from '@domains/company-sales/public-api';
import type { StoreWeekSales } from '@domains/company-sales/public-api';
import { CompanyStore as CompanyProfileStore } from '../../state/company/company.store';
import { CompanyStoresLinksStore } from '../../state/company-stores-links/company-stores-links.store';

const store: CompanyStore = {
  id: 'tienda-1',
  companyId: 'empresa-1',
  ownerUserId: 'user-1',
  sellerId: 'vendedor-1',
  name: 'Tienda Centro',
  description: 'Sucursal central',
  participationPercentage: 100,
  createdAt: '2026-10-21T10:00:00.000Z',
};

const companyOwnedStore: CompanyStore = {
  ...store,
  id: 'tienda-2',
  sellerId: '',
  name: 'Tienda Propia',
  description: '',
  participationPercentage: 0,
};

describe('CompanyStoresComponent', () => {
  const stores = signal<CompanyStore[]>([]);
  const storesLoading = signal(false);
  const error = signal<string | null>(null);
  const weekSalesByStore = signal(new Map<string, StoreWeekSales>());
  const storeLogoUrls = signal(new Map<string, string | null>());
  const portal = {
    stores: stores.asReadonly(),
    weekSalesByStore: weekSalesByStore.asReadonly(),
    storeLogoUrls: storeLogoUrls.asReadonly(),
    loadOrders: vi.fn(),
    storesLoading: storesLoading.asReadonly(),
    storeSaving: signal(false).asReadonly(),
    storeError: signal<string | null>(null).asReadonly(),
    error: error.asReadonly(),
    loadStores: vi.fn(),
    createStore: vi.fn(() => of(store)),
    clearStoreError: vi.fn(),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const companyProfile = signal<{
    address?: string;
    city?: string;
    department?: string;
    country?: string;
    phone?: string;
  } | null>(null);

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyStoresComponent],
      providers: [
        provideRouter([]),
        { provide: CompanyPortalStore, useValue: portal },
        { provide: SeoService, useValue: seo },
        {
          provide: CompanyProfileStore,
          useValue: { company: companyProfile.asReadonly() },
        },
        CompanyStoresLinksStore,
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyStoresComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    stores.set([]);
    weekSalesByStore.set(new Map());
    storeLogoUrls.set(new Map());
    storesLoading.set(false);
    error.set(null);
    companyProfile.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar las tiendas al entrar', async () => {
    await setup();

    expect(portal.loadStores).toHaveBeenCalled();
  });

  it('debe listar tiendas con participación y storefront', async () => {
    stores.set([store]);
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="company-store-row"]'),
    ).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Tienda Centro');
    expect(fixture.nativeElement.textContent).toContain('Tiendas del negocio activo');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-participation"]')
        .textContent,
    ).toContain('100%');
    expect(
      fixture.nativeElement
        .querySelector('[data-testid="company-store-link-tienda-1"]')
        .getAttribute('href'),
    ).toBe('/tienda/tienda-1/shop');
  });

  it('debe mostrar el logo de la tienda cuando tiene logo', async () => {
    stores.set([store]);
    storeLogoUrls.set(new Map([['tienda-1', 'https://cdn.test/logo.png']]));
    const fixture = await setup();
    const logo = fixture.nativeElement.querySelector('[data-testid="company-store-logo"]');

    expect(logo).not.toBeNull();
    expect(logo.getAttribute('src')).toBe('https://cdn.test/logo.png');
    expect(logo.getAttribute('alt')).toBe('Logo de Tienda Centro');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-logo-fallback"]'),
    ).toBeNull();
  });

  it('debe mostrar el icono de respaldo cuando la tienda no tiene logo', async () => {
    stores.set([store]);
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('[data-testid="company-store-logo"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-logo-fallback"]'),
    ).not.toBeNull();
  });

  it('debe ocultar la participación cuando la tienda no tiene vendedor', async () => {
    stores.set([companyOwnedStore]);
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-participation"]'),
    ).toBeNull();
  });

  it('debe mostrar enlaces de ubicación para Google Maps y Waze', async () => {
    stores.set([
      {
        ...store,
        address: 'Calle 1 #100',
        city: 'Managua',
        department: 'Managua',
      },
    ]);
    const fixture = await setup();
    const query = encodeURIComponent('Calle 1 #100, Managua');
    const google = fixture.nativeElement.querySelector(
      '[data-testid="company-store-location-tienda-1"]',
    ) as HTMLAnchorElement;
    const waze = fixture.nativeElement.querySelector(
      '[data-testid="company-store-waze-tienda-1"]',
    ) as HTMLAnchorElement;

    expect(google).not.toBeNull();
    expect(google.getAttribute('href')).toBe(
      `https://www.google.com/maps/search/?api=1&query=${query}`,
    );
    expect(google.getAttribute('target')).toBe('_blank');
    expect(google.getAttribute('rel')).toBe('noopener noreferrer');
    expect(google.getAttribute('aria-label')).toContain('Google Maps');
    expect(google.textContent).toContain('Ubicación');
    expect(waze).not.toBeNull();
    expect(waze.getAttribute('href')).toBe(`https://www.waze.com/ul?q=${query}&navigate=yes`);
    expect(waze.getAttribute('target')).toBe('_blank');
    expect(waze.getAttribute('rel')).toBe('noopener noreferrer');
    expect(waze.getAttribute('aria-label')).toContain('Waze');
  });

  it('debe usar la dirección de la empresa si la tienda no tiene ubicación propia', async () => {
    stores.set([store]);
    companyProfile.set({ address: 'Carretera Norte km 5', city: 'Managua' });
    const fixture = await setup();
    const google = fixture.nativeElement.querySelector(
      '[data-testid="company-store-location-tienda-1"]',
    ) as HTMLAnchorElement;

    expect(google.getAttribute('href')).toContain(
      encodeURIComponent('Carretera Norte km 5, Managua'),
    );
  });

  it('debe mostrar el botón de WhatsApp con el teléfono de la tienda', async () => {
    stores.set([{ ...store, phone: '+505 8888-0001' }]);
    const fixture = await setup();
    const whatsapp = fixture.nativeElement.querySelector(
      '[data-testid="company-store-whatsapp-tienda-1"]',
    ) as HTMLAnchorElement;

    expect(whatsapp).not.toBeNull();
    expect(whatsapp.getAttribute('href')).toBe(
      `https://wa.me/50588880001?text=${encodeURIComponent('Hola, quiero información sobre la tienda Tienda Centro.')}`,
    );
    expect(whatsapp.getAttribute('target')).toBe('_blank');
    expect(whatsapp.getAttribute('rel')).toBe('noopener noreferrer');
    expect(whatsapp.getAttribute('aria-label')).toContain('WhatsApp');
    expect(whatsapp.textContent).toContain('WhatsApp');
  });

  it('debe usar el teléfono de la empresa en WhatsApp si la tienda no tiene uno', async () => {
    stores.set([store]);
    companyProfile.set({ phone: '+505 7777-2222' });
    const fixture = await setup();
    const whatsapp = fixture.nativeElement.querySelector(
      '[data-testid="company-store-whatsapp-tienda-1"]',
    ) as HTMLAnchorElement;

    expect(whatsapp.getAttribute('href')).toContain('https://wa.me/50577772222?text=');
  });

  it('debe abrir el formulario y crear una tienda', async () => {
    const fixture = await setup();

    fixture.componentInstance.openCreate();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-form"]'),
    ).not.toBeNull();

    fixture.componentInstance.form.patchValue({ name: 'Nueva', description: 'Principal' });
    fixture.componentInstance.submit();

    expect(portal.createStore).toHaveBeenCalledWith({
      name: 'Nueva',
      description: 'Principal',
    });
    expect(fixture.componentInstance.creating()).toBe(false);
  });

  it('no debe crear una tienda con nombre inválido', async () => {
    const fixture = await setup();

    fixture.componentInstance.openCreate();
    fixture.componentInstance.form.patchValue({ name: '' });
    fixture.componentInstance.submit();

    expect(portal.createStore).not.toHaveBeenCalled();
  });

  it('debe cargar las órdenes para el gráfico al entrar', async () => {
    await setup();

    expect(portal.loadOrders).toHaveBeenCalled();
  });

  it('debe mostrar el total de la semana de cada tienda', async () => {
    stores.set([store]);
    weekSalesByStore.set(
      new Map([['tienda-1', { total: 250, count: 3, orders: 4, averageTicket: 83.33, days: [] }]]),
    );
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-total"]').textContent,
    ).toContain('250');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-count"]').textContent,
    ).toContain('3 ventas');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-orders"]').textContent,
    ).toContain('4');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-ticket"]').textContent,
    ).toContain('83.33');
  });

  it('debe mostrar carga, vacío y error', async () => {
    storesLoading.set(true);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();

    storesLoading.set(false);
    fixture.detectChanges();
    const empty = fixture.nativeElement.querySelector('[data-testid="company-stores-empty"]');
    expect(empty).not.toBeNull();
    expect(empty.textContent).toContain('El negocio activo todavía no tiene tiendas.');

    error.set('No se pudieron cargar las tiendas.');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-stores-error"]').textContent,
    ).toContain('No se pudieron cargar las tiendas.');
  });
});
