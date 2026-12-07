import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_LOCATION_REPOSITORY } from '../../repositories/company-location.repository';
import type { CompanyLocationRepository } from '../../repositories/company-location.repository';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationStock,
  CompanyTransferFormValue,
} from '../../models/company-location.model';
import { CompanyLocationStore } from './company-location.store';

const LOCATION: CompanyLocation = {
  id: 'loc-1',
  companyId: 'e-1',
  businessId: null,
  code: 'BOD-01',
  name: 'Bodega',
  type: 'bodega',
  address: '',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const STOCK: CompanyLocationStock = {
  locationId: 'loc-1',
  locationCode: 'BOD-01',
  locationName: 'Bodega',
  itemId: 'p-1',
  sku: 'SKU-1',
  name: 'Producto',
  stock: 5,
  totalStock: 15,
};

const FORM: CompanyLocationFormValue = {
  code: 'BOD-01',
  name: 'Bodega',
  type: 'bodega',
  address: '',
  isDefault: true,
  active: true,
};

const TRANSFER: CompanyTransferFormValue = {
  itemId: 'p-1',
  originId: 'loc-1',
  destinationId: 'loc-2',
  quantity: 3,
};

describe('CompanyLocationStore', () => {
  let repo: CompanyLocationRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      list: vi.fn(() => of([LOCATION])),
      create: vi.fn(() => of({ ...LOCATION, id: 'loc-2' })),
      update: vi.fn(() => of({ ...LOCATION, name: 'Actualizada' })),
      stockByLocation: vi.fn(() => of([STOCK])),
      stockByItem: vi.fn(() => of([STOCK])),
      setStock: vi.fn(() => of({ ...STOCK, stock: 9 })),
      transfer: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyLocationStore,
        { provide: COMPANY_LOCATION_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyLocationStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar, crear y actualizar ubicaciones', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.locations()).toEqual([LOCATION]));
    expect(store.locationCount()).toBe(1);

    store.create(FORM);
    await vi.waitFor(() => expect(store.locations()).toHaveLength(2));
    expect(store.lastLocationSaved()?.id).toBe('loc-2');

    store.update({ id: 'loc-2', form: { ...FORM, name: 'Actualizada' } });
    await vi.waitFor(() => expect(store.locations()[0].name).toBe('Actualizada'));
    store.acknowledgeLocationSaved();
    expect(store.lastLocationSaved()).toBeNull();
  });

  it('debe seleccionar ubicación, cargar y ajustar stock', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.locations()).toHaveLength(1));
    store.selectLocation('loc-1');
    expect(store.selectedLocation()).toEqual(LOCATION);
    store.loadStock('loc-1');
    await vi.waitFor(() => expect(store.stock()).toEqual([STOCK]));

    store.setStock({ itemId: 'p-1', stock: 9 });
    await vi.waitFor(() => expect(store.stock()[0].stock).toBe(9));
    expect(store.lastStockSaved()?.stock).toBe(9);
    store.acknowledgeStockSaved();
    expect(store.lastStockSaved()).toBeNull();
  });

  it('debe transferir y recargar el stock', async () => {
    const store = setup();
    store.selectLocation('loc-1');
    store.loadStock('loc-1');
    await vi.waitFor(() => expect(store.stock()).toHaveLength(1));

    store.transfer(TRANSFER);
    await vi.waitFor(() => expect(store.transferSaved()).toBe(true));
    expect(repo.transfer).toHaveBeenCalledWith(TRANSFER);
    store.acknowledgeTransferSaved();
    expect(store.transferSaved()).toBe(false);
  });

  it('debe validar ubicaciones, stock y transferencias', () => {
    const store = setup();
    store.create({ ...FORM, code: 'x' });
    expect(store.error()).toContain('código');

    store.selectLocation('loc-1');
    store.setStock({ itemId: 'p-1', stock: -1 });
    expect(store.stockError()).toContain('entero');

    store.transfer({ ...TRANSFER, originId: 'loc-1', destinationId: 'loc-1' });
    expect(store.transferError()).toContain('distintos');
    expect(repo.transfer).not.toHaveBeenCalled();
  });

  it('debe reportar errores de ubicaciones, stock y transferencias', async () => {
    const store = setup();

    vi.mocked(repo.list).mockReturnValueOnce(throwError(() => new Error('falló listar')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('falló listar'));

    vi.mocked(repo.create).mockReturnValueOnce(throwError(() => new Error('falló crear')));
    store.create(FORM);
    await vi.waitFor(() => expect(store.error()).toBe('falló crear'));

    store.selectLocation('loc-1');
    vi.mocked(repo.stockByLocation).mockReturnValueOnce(throwError(() => new Error('falló stock')));
    store.loadStock('loc-1');
    await vi.waitFor(() => expect(store.stockError()).toBe('falló stock'));

    vi.mocked(repo.setStock).mockReturnValueOnce(throwError(() => new Error('falló ajustar')));
    store.setStock({ itemId: 'p-1', stock: 1 });
    await vi.waitFor(() => expect(store.stockError()).toBe('falló ajustar'));

    vi.mocked(repo.transfer).mockReturnValueOnce(throwError(() => new Error('falló transferir')));
    store.transfer(TRANSFER);
    await vi.waitFor(() => expect(store.transferError()).toBe('falló transferir'));
  });
});
