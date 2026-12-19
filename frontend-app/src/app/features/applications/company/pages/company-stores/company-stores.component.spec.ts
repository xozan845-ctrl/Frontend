import { signal } from '@angular/core';
import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import CompanyStoresComponent from './company-stores.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { SeoService } from '@core/services/seo/seo.service';
import type { CompanyStore } from '@domains/company-sales/public-api';
import type { StoreWeekSales } from '@domains/company-sales/public-api';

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

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyStoresComponent],
      providers: [
        provideRouter([]),
        { provide: CompanyPortalStore, useValue: portal },
        { provide: SeoService, useValue: seo },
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
    weekSalesByStore.set(new Map([['tienda-1', { total: 250, count: 3, days: [] }]]));
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-total"]').textContent,
    ).toContain('250');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-store-week-count"]').textContent,
    ).toContain('3 ventas');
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
