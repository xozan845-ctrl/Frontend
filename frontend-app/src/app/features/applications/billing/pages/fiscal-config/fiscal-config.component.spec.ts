import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { FiscalConfigStore } from '../../state/fiscal-config/fiscal-config.store';
import FiscalConfigComponent from './fiscal-config.component';

describe('FiscalConfigComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const capabilities = { ready: () => true, hasFeature: vi.fn(() => true) };
  const store = {
    config: signal({
      companyId: 'e-1',
      businessId: null,
      jurisdiction: 'NI',
      eInvoicing: false,
      pdfFormat: false,
      provider: 'simulado',
      environment: 'pruebas',
      certificationStatus: 'no_aplica',
      issuesFiscalReceipt: false,
      vatRate: 0.15,
      currency: 'C$',
      currencyIso: 'NIO',
      locale: 'es-NI',
      timeZone: 'America/Managua',
      taxActive: false,
      pricesIncludeTax: true,
      withholdingActive: false,
      withholdingRate: 0,
    }),
    certification: signal('No aplica'),
    issuesFiscalReceipt: signal(false),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    load: vi.fn(() => Promise.resolve()),
    save: vi.fn(() => Promise.resolve(true)),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [FiscalConfigComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: CapabilitiesStore, useValue: capabilities },
        { provide: FiscalConfigStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(FiscalConfigComponent);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe mostrar el estado fiscal y guardar cambios', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="billing-fiscal-config-page"]')).not.toBeNull();
    expect(
      host.querySelector('[data-testid="fiscal-config-certification"]')?.textContent,
    ).toContain('No aplica');

    (host.querySelector('[data-testid="fiscal-config-einvoicing"]') as HTMLInputElement).click();
    (host.querySelector('[data-testid="fiscal-config-save"]') as HTMLButtonElement).click();
    await Promise.resolve();

    expect(store.save).toHaveBeenCalledWith(
      expect.objectContaining({ jurisdiction: 'NI', eInvoicing: true }),
    );
  });

  it('debe avisar cuando el plan no incluye facturación electrónica', async () => {
    capabilities.hasFeature.mockReturnValueOnce(false);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="fiscal-config-capability"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="fiscal-config-save"]')?.hasAttribute('disabled')).toBe(
      true,
    );
  });
});
