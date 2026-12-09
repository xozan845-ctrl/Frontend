import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { TAX_REPOSITORY } from '../../repositories/company-tax.repository';
import { TaxStore } from './company-tax.store';
import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';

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

describe('TaxStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listJurisdictions: vi.fn(() => of([JURISDICTION])),
    updateJurisdiction: vi.fn(() => of({ ...JURISDICTION, name: 'Nicaragua actualizada' })),
    listRates: vi.fn(() => of([RATE])),
    saveRates: vi.fn(() => of([{ ...RATE, rate: 16 }])),
    listDeclarations: vi.fn(() => of([DECLARATION] as TaxDeclaration[])),
    generateDeclarations: vi.fn(() => of([DECLARATION] as TaxDeclaration[])),
    presentDeclaration: vi.fn(() => of({ ...DECLARATION, status: 'presentada' })),
    payDeclaration: vi.fn(() => of({ ...DECLARATION, status: 'pagada' })),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        TaxStore,
        { provide: TAX_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(TaxStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar jurisdicciones, tasas y declaraciones', async () => {
    const store = setup();
    await store.load();

    expect(store.jurisdictions()).toHaveLength(1);
    expect(store.rates()).toEqual([RATE]);
    expect(store.declarations()).toHaveLength(1);
    expect(store.selectedJurisdiction()).toBe('NI');
    expect(store.totalVatPayable()).toBe(100);
    expect(store.totalIncomeTaxPayable()).toBe(20);
    expect(store.pendingDeclarations()).toBe(1);
  });

  it('debe actualizar jurisdicciones y tasas', async () => {
    const store = setup();
    await store.load();

    expect(
      (
        await store.saveJurisdiction('NI', {
          name: 'Nicaragua actualizada',
          active: true,
          vatRate: 15,
          incomeTaxRate: 30,
        })
      ).ok,
    ).toBe(true);
    expect(store.jurisdictions()[0].name).toBe('Nicaragua actualizada');

    expect((await store.saveRates('NI', [{ ...RATE, rate: 16 }])).ok).toBe(true);
    expect(store.rates()[0].rate).toBe(16);
  });

  it('debe generar, presentar y pagar declaraciones', async () => {
    const store = setup();
    await store.load();

    expect((await store.generateDeclarations()).ok).toBe(true);
    expect((await store.presentDeclaration('decl-1')).ok).toBe(true);
    expect(store.declarations()[0].status).toBe('presentada');
    expect((await store.payDeclaration('decl-1')).ok).toBe(true);
    expect(store.declarations()[0].status).toBe('pagada');
  });

  it('debe reportar errores del API', async () => {
    repo.listJurisdictions.mockReturnValueOnce(throwError(() => new Error('sin impuestos')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin impuestos');

    repo.listRates.mockReturnValueOnce(throwError(() => new Error('sin tasas')));
    await store.selectJurisdiction('NI');
    expect(store.error()).toBe('sin tasas');

    repo.updateJurisdiction.mockReturnValueOnce(throwError(() => new Error('falló guardar')));
    expect(
      (
        await store.saveJurisdiction('NI', {
          name: 'X',
          active: true,
          vatRate: 0,
          incomeTaxRate: 0,
        })
      ).ok,
    ).toBe(false);

    repo.saveRates.mockReturnValueOnce(throwError(() => new Error('falló tasas')));
    expect((await store.saveRates('NI', [RATE])).ok).toBe(false);

    repo.generateDeclarations.mockReturnValueOnce(throwError(() => new Error('falló generar')));
    expect((await store.generateDeclarations()).ok).toBe(false);

    repo.presentDeclaration.mockReturnValueOnce(throwError(() => new Error('falló presentar')));
    expect((await store.presentDeclaration('x')).ok).toBe(false);

    repo.payDeclaration.mockReturnValueOnce(throwError(() => new Error('falló pagar')));
    expect((await store.payDeclaration('x')).ok).toBe(false);
  });
});
