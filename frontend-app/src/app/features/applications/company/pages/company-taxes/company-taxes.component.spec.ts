import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { TaxStore } from '../../state/company-tax/company-tax.store';
import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';
import CompanyTaxesComponent from './company-taxes.component';

const JURISDICTION: TaxJurisdiction = {
  code: 'NI',
  name: 'Nicaragua',
  countryIso: 'NI',
  subdivision: '',
  currency: 'C$',
  currencyIso: 'NIO',
  locale: 'es-NI',
  timezone: 'America/Managua',
  vatRate: 15,
  incomeTaxRate: 30,
  declarationPeriod: 'mensual',
  active: true,
};

const RATE: TaxRate = { code: 'IVA15', name: 'IVA 15%', rate: 15, exempt: false, active: true };

const DECLARATION: TaxDeclaration = {
  id: 'decl-1',
  jurisdiction: 'NI',
  type: 'iva',
  periodStart: '2026-11-01',
  periodEnd: '2026-11-30',
  taxableBase: 1000,
  vatDebit: 150,
  vatCredit: 50,
  vatPayable: 100,
  incomeTaxPayable: 20,
  total: 120,
  status: 'generada',
  generatedAt: '2026-12-01T00:00:00.000Z',
  presentedAt: '',
};

describe('CompanyTaxesComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    jurisdictions: signal([JURISDICTION]),
    declarations: signal([DECLARATION]),
    rates: signal([RATE]),
    selectedJurisdiction: signal('NI'),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    totalVatPayable: signal(100),
    totalIncomeTaxPayable: signal(20),
    pendingDeclarations: signal(1),
    load: vi.fn(),
    selectJurisdiction: vi.fn(() => Promise.resolve()),
    saveJurisdiction: vi.fn(() => Promise.resolve({ ok: true })),
    saveRates: vi.fn(() => Promise.resolve({ ok: true })),
    generateDeclarations: vi.fn(() => Promise.resolve({ ok: true })),
    presentDeclaration: vi.fn(() => Promise.resolve({ ok: true })),
    payDeclaration: vi.fn(() => Promise.resolve({ ok: true })),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyTaxesComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: TaxStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyTaxesComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe listar jurisdicciones y abrir la edición', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="company-taxes-page"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="tax-jurisdiction-row"]').length).toBe(1);
    expect(host.textContent).toContain('Nicaragua');

    (host.querySelector('[data-testid="tax-edit-NI"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="tax-edit-dialog"]')).not.toBeNull();
  });

  it('debe cambiar a tasas y guardar', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="tax-tab-tasas"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="tax-rate-row"]').length).toBe(1);

    (host.querySelector('[data-testid="tax-save-rates"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.saveRates).toHaveBeenCalledWith('NI', [RATE]);
  });

  it('debe mostrar declaraciones y pagar', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="tax-tab-declaraciones"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.querySelectorAll('[data-testid="tax-declaration-row"]').length).toBe(1);
    expect(host.querySelector('[data-testid="tax-kpi-vat"]')?.textContent).toContain('C$');

    (host.querySelector('[data-testid="tax-pay-decl-1"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.payDeclaration).toHaveBeenCalledWith('decl-1');

    (host.querySelector('[data-testid="tax-generate"]') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(store.generateDeclarations).toHaveBeenCalled();
  });
});
