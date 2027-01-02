import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SeoService } from '@core/services/seo/seo.service';
import {
  BILLING_CLIENTS,
  BILLING_INVOICES,
  BILLING_PRODUCTS,
} from '../../constants/billing.fixtures';
import { BillingStore } from '../../state/billing/billing.store';
import NewInvoiceComponent from './new-invoice.component';

describe('NewInvoiceComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    products: signal(BILLING_PRODUCTS),
    recentInvoices: signal(BILLING_INVOICES.slice(0, 3)),
    clients: signal(BILLING_CLIENTS),
    categories: signal(['Cremas', 'Maquillaje', 'Accesorios']),
    loading: signal(false),
    load: vi.fn(),
    emitInvoice: vi.fn(() => Promise.resolve({ ok: true, invoice: BILLING_INVOICES[0] })),
    filterClients: vi.fn((query: string) =>
      BILLING_CLIENTS.filter((client) =>
        `${client.name} ${client.code} ${client.phone}`.toLowerCase().includes(query.toLowerCase()),
      ),
    ),
    filterProducts: vi.fn((query: string, category: string | null) =>
      BILLING_PRODUCTS.filter(
        (product) =>
          (!category || product.category === category) &&
          `${product.name} ${product.sku}`.toLowerCase().includes(query.toLowerCase()),
      ),
    ),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [NewInvoiceComponent],
      providers: [
        provideRouter([]),
        { provide: SeoService, useValue: seo },
        { provide: BillingStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(NewInvoiceComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe pintar el POS de facturación con el SEO de la página', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(seo.setPage).toHaveBeenCalledWith('Nueva factura — Facturación', expect.any(String));
    expect(host.querySelector('[data-testid="billing-new-invoice-page"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="billing-client-card"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="billing-info-card"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="billing-catalog-card"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="billing-draft-empty"]')).not.toBeNull();
  });

  it('debe agregar productos y recalcular los totales', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector(
        '[data-testid="billing-product-card-prod-1"] [data-testid="billing-add-product"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="billing-draft-count"]')?.textContent).toContain(
      '1 producto',
    );
    expect(host.querySelector('[data-testid="billing-totals-subtotal"]')?.textContent).toContain(
      'C$480.00',
    );
    expect(host.querySelector('[data-testid="billing-totals-tax"]')?.textContent).toContain(
      'C$72.00',
    );
    expect(host.querySelector('[data-testid="billing-totals-total"]')?.textContent).toContain(
      'C$552.00',
    );
  });

  it('debe pedir cliente antes de emitir y luego mostrar el aviso de diseño', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector(
        '[data-testid="billing-product-card-prod-1"] [data-testid="billing-add-product"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    (host.querySelector('[data-testid="billing-emit-invoice"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="billing-notice"]')?.textContent).toContain(
      'Selecciona un cliente',
    );

    (
      host.querySelector('[data-testid="billing-client-option-cli-1"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    (host.querySelector('[data-testid="billing-emit-invoice"]') as HTMLButtonElement).click();
    await Promise.resolve();
    fixture.detectChanges();

    expect(store.emitInvoice).toHaveBeenCalled();
    expect(host.querySelector('[data-testid="billing-notice"]')?.textContent).toContain('Factura');
  });

  it('debe desplazar las facturas recientes con el botón del encabezado', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const section = host.querySelector('#facturas-recientes') as HTMLElement;
    const scrollIntoView = vi.fn();
    section.scrollIntoView = scrollIntoView;

    (
      host.querySelector('[data-testid="billing-goto-recent-invoices"]') as HTMLButtonElement
    ).click();

    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
  });

  it('debe filtrar clientes y productos por término', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    const clientSearch = host.querySelector(
      '[data-testid="billing-client-search"]',
    ) as HTMLInputElement;
    clientSearch.value = 'carlos';
    clientSearch.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid^="billing-client-option-"]').length).toBe(1);

    const productSearch = host.querySelector(
      '[data-testid="billing-product-search"]',
    ) as HTMLInputElement;
    productSearch.value = 'tinte';
    productSearch.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid^="billing-product-card-"]').length).toBe(2);
  });
});
