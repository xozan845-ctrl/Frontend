import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_SERIAL_REPOSITORY } from '../../repositories/company-serial.repository';
import type { CompanySerialRepository } from '../../repositories/company-serial.repository';
import type {
  CompanySerialUnit,
  CompanySerialUnitFormValue,
} from '../../models/company-serial.model';
import { CompanySerialStore } from './company-serial.store';
import type { CatalogProduct } from '../../../catalog/public-api';

const UNIT: CompanySerialUnit = {
  id: 'u-1',
  companyId: 'e-1',
  itemId: 'p-1',
  serial: 'SN-1',
  imei: '',
  locationId: null,
  status: 'disponible',
  metadata: {},
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const FORM: CompanySerialUnitFormValue = {
  serial: 'SN-1',
  imei: '',
  locationId: '',
  status: 'disponible',
};

const PRODUCT: CatalogProduct = {
  id: 'p-1',
  companyId: 'e-1',
  sku: 'SKU-1',
  name: 'Equipo',
  description: '',
  category: 'Electronics',
  basePrice: 100,
  stock: 10,
  status: 'disponible',
  operationalStatus: 'activo',
  cost: 50,
  brand: '',
  barcode: '',
  unit: 'Unidad (u)',
  allowFractions: false,
  purchaseUnit: 'Igual que la de venta',
  contentAmount: 0,
  contentUnit: 'Sin contenido',
  priceType: 'fijo',
  costType: 'fijo',
  minStock: 0,
  maxStock: null,
  warrantyMonths: null,
  isRawMaterial: false,
  location: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  trackSerial: true,
};

describe('CompanySerialStore', () => {
  let repo: CompanySerialRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      list: vi.fn(() => of([UNIT])),
      create: vi.fn(() => of({ ...UNIT, id: 'u-2' })),
      update: vi.fn(() => of({ ...UNIT, serial: 'SN-2' })),
      setSerialization: vi.fn((_itemId: string, active: boolean) => of(active)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanySerialStore,
        { provide: COMPANY_SERIAL_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanySerialStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe seleccionar producto, cargar series y alternar serialización', async () => {
    const store = setup();
    store.selectProduct(PRODUCT);
    expect(store.serializationEnabled()).toBe(true);
    store.load('p-1');
    await vi.waitFor(() => expect(store.units()).toEqual([UNIT]));
    expect(store.unitCount()).toBe(1);

    store.toggleSerialization(false);
    await vi.waitFor(() => expect(store.serializationEnabled()).toBe(false));
    expect(repo.setSerialization).toHaveBeenCalledWith('p-1', false);
  });

  it('debe crear y actualizar series', async () => {
    const store = setup();
    store.selectProduct(PRODUCT);

    store.create(FORM);
    await vi.waitFor(() => expect(store.units()).toHaveLength(1));
    expect(store.lastSaved()?.id).toBe('u-2');

    store.update({ id: 'u-2', form: { ...FORM, serial: 'SN-2' } });
    await vi.waitFor(() => expect(store.units()[0].serial).toBe('SN-2'));
    store.acknowledgeSaved();
    expect(store.lastSaved()).toBeNull();
  });

  it('debe validar serial y exigir producto', () => {
    const store = setup();
    store.create(FORM);
    expect(store.error()).toBe('Selecciona un producto.');

    store.selectProduct(PRODUCT);
    store.create({ ...FORM, serial: 'x' });
    expect(store.error()).toContain('serial');
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('debe reportar errores de series', async () => {
    const store = setup();
    store.selectProduct(PRODUCT);

    vi.mocked(repo.list).mockReturnValueOnce(throwError(() => new Error('falló listar')));
    store.load('p-1');
    await vi.waitFor(() => expect(store.error()).toBe('falló listar'));

    vi.mocked(repo.create).mockReturnValueOnce(throwError(() => new Error('falló crear')));
    store.create(FORM);
    await vi.waitFor(() => expect(store.error()).toBe('falló crear'));

    vi.mocked(repo.update).mockReturnValueOnce(throwError(() => new Error('falló actualizar')));
    store.update({ id: 'u-1', form: FORM });
    await vi.waitFor(() => expect(store.error()).toBe('falló actualizar'));

    vi.mocked(repo.setSerialization).mockReturnValueOnce(
      throwError(() => new Error('falló serialización')),
    );
    store.toggleSerialization(true);
    await vi.waitFor(() => expect(store.error()).toBe('falló serialización'));
  });
});
