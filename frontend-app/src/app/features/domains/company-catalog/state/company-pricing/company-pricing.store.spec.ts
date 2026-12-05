import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_PRICING_REPOSITORY } from '../../repositories/company-pricing.repository';
import type { CompanyPricingRepository } from '../../repositories/company-pricing.repository';
import type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '../../models/company-pricing.model';
import { CompanyPricingStore } from './company-pricing.store';

const LIST: CompanyPriceList = {
  id: 'l-1',
  companyId: 'e-1',
  code: 'mayorista',
  name: 'Mayorista',
  description: '',
  currency: 'NIO',
  segmentCode: 'mayorista',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const LIST_FORM: CompanyPriceListFormValue = {
  code: 'mayorista',
  name: 'Mayorista',
  description: '',
  currency: 'NIO',
  segmentCode: 'mayorista',
  isDefault: true,
  active: true,
};

const PRICE: CompanyPriceItem = {
  id: 'pr-1',
  companyId: 'e-1',
  listId: 'l-1',
  itemId: 'item-1',
  fromQuantity: 1,
  toQuantity: null,
  priceCents: 150000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PRICE_FORM: CompanyPriceItemFormValue = {
  itemId: 'item-1',
  fromQuantity: 1,
  toQuantity: null,
  price: '1500.00',
};

describe('CompanyPricingStore', () => {
  let repo: CompanyPricingRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      listPriceLists: vi.fn(() => of([LIST])),
      createPriceList: vi.fn(() => of({ ...LIST, id: 'l-2' })),
      updatePriceList: vi.fn(() => of({ ...LIST, name: 'Actualizada' })),
      listPrices: vi.fn(() => of([PRICE])),
      createPrice: vi.fn(() => of({ ...PRICE, id: 'pr-2' })),
      updatePrice: vi.fn(() => of({ ...PRICE, priceCents: 140000 })),
      deletePrice: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyPricingStore,
        { provide: COMPANY_PRICING_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanyPricingStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar listas y conservar la selección existente', async () => {
    const store = setup();
    store.loadLists();
    await vi.waitFor(() => expect(store.lists()).toEqual([LIST]));
    expect(store.listCount()).toBe(1);
    expect(store.activeListCount()).toBe(1);

    store.selectList('l-1');
    store.loadPrices('l-1');
    await vi.waitFor(() => expect(store.prices()).toEqual([PRICE]));
    expect(store.selectedList()).toEqual(LIST);
    expect(store.hasPrices()).toBe(true);

    store.loadLists();
    await vi.waitFor(() => expect(store.selectedListId()).toBe('l-1'));
  });

  it('debe crear y actualizar listas', async () => {
    const store = setup();
    store.createList(LIST_FORM);
    await vi.waitFor(() => expect(store.lists()).toHaveLength(1));
    expect(store.lastListSaved()?.id).toBe('l-2');

    store.updateList({ id: 'l-2', form: { ...LIST_FORM, name: 'Actualizada' } });
    await vi.waitFor(() => expect(store.lists()[0].name).toBe('Actualizada'));
  });

  it('debe validar listas y precios antes de llamar al API', () => {
    const store = setup();

    store.createList({ ...LIST_FORM, code: 'Mayorista' });
    expect(store.listsError()).toContain('código');
    expect(repo.createPriceList).not.toHaveBeenCalled();

    store.selectList('l-1');
    store.createPrice({ ...PRICE_FORM, price: 'abc' });
    expect(store.pricesError()).toContain('precio');
    expect(repo.createPrice).not.toHaveBeenCalled();
  });

  it('debe crear, actualizar y eliminar precios', async () => {
    const store = setup();
    store.selectList('l-1');

    store.createPrice(PRICE_FORM);
    await vi.waitFor(() => expect(store.prices()).toHaveLength(1));
    expect(store.lastPriceSaved()?.id).toBe('pr-2');

    store.updatePrice({ id: 'pr-2', form: PRICE_FORM });
    await vi.waitFor(() => expect(store.prices()[0].priceCents).toBe(140000));

    store.deletePrice('pr-1');
    await vi.waitFor(() => expect(store.prices()).toEqual([]));
    expect(store.lastPriceRemovedId()).toBe('pr-1');
    store.acknowledgePriceRemoved();
    expect(store.lastPriceRemovedId()).toBeNull();
  });

  it('debe reportar errores del API y limpiar la selección', async () => {
    const store = setup();
    vi.mocked(repo.listPriceLists).mockReturnValue(throwError(() => new Error('Sin permiso')));
    store.loadLists();
    await vi.waitFor(() => expect(store.listsError()).toBe('Sin permiso'));
    expect(notification.showError).toHaveBeenCalledWith('Sin permiso');

    store.selectList('l-1');
    store.clearSelection();
    expect(store.selectedListId()).toBeNull();
  });

  it('debe exigir lista seleccionada para operar precios', () => {
    const store = setup();
    store.createPrice(PRICE_FORM);
    expect(store.pricesError()).toBe('Selecciona una lista de precio.');
    store.deletePrice('pr-1');
    expect(repo.deletePrice).not.toHaveBeenCalled();
  });

  it('debe reportar errores de cada mutación y reconocer los guardados', async () => {
    const store = setup();

    vi.mocked(repo.createPriceList).mockReturnValueOnce(
      throwError(() => new Error('falló crear lista')),
    );
    store.createList(LIST_FORM);
    await vi.waitFor(() => expect(store.listsError()).toBe('falló crear lista'));

    vi.mocked(repo.updatePriceList).mockReturnValueOnce(
      throwError(() => new Error('falló actualizar lista')),
    );
    store.updateList({ id: 'l-1', form: LIST_FORM });
    await vi.waitFor(() => expect(store.listsError()).toBe('falló actualizar lista'));

    store.selectList('l-1');
    vi.mocked(repo.listPrices).mockReturnValueOnce(
      throwError(() => new Error('falló cargar precios')),
    );
    store.loadPrices('l-1');
    await vi.waitFor(() => expect(store.pricesError()).toBe('falló cargar precios'));

    vi.mocked(repo.createPrice).mockReturnValueOnce(
      throwError(() => new Error('falló crear precio')),
    );
    store.createPrice(PRICE_FORM);
    await vi.waitFor(() => expect(store.pricesError()).toBe('falló crear precio'));

    vi.mocked(repo.updatePrice).mockReturnValueOnce(
      throwError(() => new Error('falló actualizar precio')),
    );
    store.updatePrice({ id: 'pr-1', form: PRICE_FORM });
    await vi.waitFor(() => expect(store.pricesError()).toBe('falló actualizar precio'));

    vi.mocked(repo.deletePrice).mockReturnValueOnce(
      throwError(() => new Error('falló eliminar precio')),
    );
    store.deletePrice('pr-1');
    await vi.waitFor(() => expect(store.pricesError()).toBe('falló eliminar precio'));

    store.createList(LIST_FORM);
    await vi.waitFor(() => expect(store.lastListSaved()).not.toBeNull());
    store.acknowledgeLastListSaved();
    expect(store.lastListSaved()).toBeNull();

    store.createPrice(PRICE_FORM);
    await vi.waitFor(() => expect(store.lastPriceSaved()).not.toBeNull());
    store.acknowledgeLastPriceSaved();
    expect(store.lastPriceSaved()).toBeNull();
  });
});
