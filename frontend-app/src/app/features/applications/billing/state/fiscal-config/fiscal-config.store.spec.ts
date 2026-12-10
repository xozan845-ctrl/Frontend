import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { FISCAL_CONFIG_REPOSITORY } from '../../repositories/fiscal-config.repository';
import { FiscalConfigStore } from './fiscal-config.store';

const CONFIG = {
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
};

describe('FiscalConfigStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    get: vi.fn(() => of(CONFIG)),
    save: vi.fn(() => of({ ...CONFIG, eInvoicing: true })),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        FiscalConfigStore,
        { provide: FISCAL_CONFIG_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(FiscalConfigStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe exponer el estado fiscal antes y después de cargar', async () => {
    const store = setup();
    expect(store.certification()).toBe('—');
    expect(store.issuesFiscalReceipt()).toBe(false);
    await store.load();
    expect(store.certification()).toBe('No aplica');
  });

  it('debe cargar la configuración', async () => {
    const store = setup();
    await store.load();

    expect(store.config()?.jurisdiction).toBe('NI');
    expect(store.error()).toBeNull();
  });

  it('debe guardar y notificar', async () => {
    const store = setup();
    await store.load();

    expect(
      await store.save({
        jurisdiction: 'NI',
        eInvoicing: true,
        pdfFormat: false,
        provider: 'simulado',
        environment: 'pruebas',
        taxActive: false,
        pricesIncludeTax: true,
      }),
    ).toBe(true);
    expect(store.config()?.eInvoicing).toBe(true);
    expect(notification.showSuccess).toHaveBeenCalledWith('Configuración fiscal guardada.');
  });

  it('debe reportar errores de lectura y guardado', async () => {
    repo.get.mockReturnValueOnce(throwError(() => new Error('sin config')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin config');

    TestBed.resetTestingModule();
    const reloaded = setup();
    await reloaded.load();
    repo.save.mockReturnValueOnce(throwError(() => new Error('')));
    expect(
      await reloaded.save({
        jurisdiction: 'NI',
        eInvoicing: true,
        pdfFormat: false,
        provider: 'simulado',
        environment: 'pruebas',
        taxActive: false,
        pricesIncludeTax: true,
      }),
    ).toBe(false);
    expect(reloaded.error()).toBe('No se pudo guardar la configuración fiscal.');
  });
});
