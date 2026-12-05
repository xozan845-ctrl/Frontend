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

const TARIFF = {
  id: 't-1',
  companyId: 'e-1',
  itemId: 'item-1',
  from: '2026-12-20',
  to: '2026-12-31',
  priceCents: 25000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const SCALE = {
  id: 's-1',
  companyId: 'e-1',
  itemId: 'item-1',
  fromQuantity: 10,
  toQuantity: 20,
  priceCents: 150000,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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
      listTariffs: vi.fn(() => of([TARIFF])),
      createTariff: vi.fn(() => of({ ...TARIFF, id: 't-2' })),
      updateTariff: vi.fn(() => of({ ...TARIFF, id: 't-2', priceCents: 30000 })),
      deleteTariff: vi.fn(() => of(undefined)),
      listScales: vi.fn(() => of([SCALE])),
      createScale: vi.fn(() => of({ ...SCALE, id: 's-2' })),
      updateScale: vi.fn(() => of({ ...SCALE, id: 's-2', priceCents: 140000 })),
      deleteScale: vi.fn(() => of(undefined)),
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

  it('debe cargar y mutar tarifas del producto seleccionado', async () => {
    const store = setup();
    store.selectItem('item-1');
    store.loadTariffs('item-1');
    await vi.waitFor(() => expect(store.tariffs()).toHaveLength(1));
    expect(store.tariffCount()).toBe(1);

    store.createTariff({ from: '2026-12-01', to: '2026-12-31', price: '250' });
    await vi.waitFor(() => expect(store.tariffs()).toHaveLength(2));
    expect(store.lastTariffSaved()?.id).toBe('t-2');

    store.updateTariff({ id: 't-2', form: { from: '2026-12-01', to: '2026-12-31', price: '300' } });
    await vi.waitFor(() => expect(store.tariffs()[0].priceCents).toBe(30000));

    store.deleteTariff('t-2');
    await vi.waitFor(() => expect(store.tariffs()).toHaveLength(1));
    expect(store.lastTariffRemovedId()).toBe('t-2');
    store.acknowledgeTariffRemoved();
    expect(store.lastTariffRemovedId()).toBeNull();
    store.acknowledgeLastTariffSaved();
    expect(store.lastTariffSaved()).toBeNull();
  });

  it('debe cargar y mutar escalas del producto seleccionado', async () => {
    const store = setup();
    store.selectItem('item-1');
    store.loadScales('item-1');
    await vi.waitFor(() => expect(store.scales()).toHaveLength(1));

    store.createScale({ fromQuantity: 1, toQuantity: null, price: '10' });
    await vi.waitFor(() => expect(store.scales()).toHaveLength(2));
    expect(store.lastScaleSaved()?.id).toBe('s-2');

    store.updateScale({ id: 's-2', form: { fromQuantity: 1, toQuantity: 5, price: '9' } });
    await vi.waitFor(() => expect(store.scales()[0].priceCents).toBe(140000));

    store.deleteScale('s-2');
    await vi.waitFor(() => expect(store.scales()).toHaveLength(1));
    expect(store.lastScaleRemovedId()).toBe('s-2');
    store.acknowledgeScaleRemoved();
    expect(store.lastScaleRemovedId()).toBeNull();
    store.acknowledgeLastScaleSaved();
    expect(store.lastScaleSaved()).toBeNull();
  });

  it('debe validar tarifas/escalas y exigir producto', () => {
    const store = setup();
    store.createTariff({ from: '2026-12-31', to: '2026-12-01', price: '1' });
    expect(store.tariffsError()).toBe('Selecciona un producto.');

    store.selectItem('item-1');
    store.createTariff({ from: '2026-12-31', to: '2026-12-01', price: '1' });
    expect(store.tariffsError()).toContain('fecha final');

    store.createScale({ fromQuantity: 0, toQuantity: null, price: '1' });
    expect(store.scalesError()).toContain('cantidad desde');
    expect(repo.createTariff).not.toHaveBeenCalled();
    expect(repo.createScale).not.toHaveBeenCalled();
  });

  it('debe reportar errores de tarifas y escalas', async () => {
    const store = setup();
    store.selectItem('item-1');

    vi.mocked(repo.listTariffs).mockReturnValueOnce(throwError(() => new Error('falló tarifas')));
    store.loadTariffs('item-1');
    await vi.waitFor(() => expect(store.tariffsError()).toBe('falló tarifas'));

    vi.mocked(repo.createTariff).mockReturnValueOnce(
      throwError(() => new Error('falló crear tarifa')),
    );
    store.createTariff({ from: '2026-12-01', to: '2026-12-31', price: '1' });
    await vi.waitFor(() => expect(store.tariffsError()).toBe('falló crear tarifa'));

    vi.mocked(repo.listScales).mockReturnValueOnce(throwError(() => new Error('falló escalas')));
    store.loadScales('item-1');
    await vi.waitFor(() => expect(store.scalesError()).toBe('falló escalas'));

    vi.mocked(repo.createScale).mockReturnValueOnce(
      throwError(() => new Error('falló crear escala')),
    );
    store.createScale({ fromQuantity: 1, toQuantity: null, price: '1' });
    await vi.waitFor(() => expect(store.scalesError()).toBe('falló crear escala'));
  });

  it('debe reportar errores al actualizar o eliminar tarifas y escalas', async () => {
    const store = setup();
    store.selectItem('item-1');

    vi.mocked(repo.updateTariff).mockReturnValueOnce(
      throwError(() => new Error('falló actualizar tarifa')),
    );
    store.updateTariff({ id: 't-1', form: { from: '2026-01-01', to: '2026-01-02', price: '1' } });
    await vi.waitFor(() => expect(store.tariffsError()).toBe('falló actualizar tarifa'));

    vi.mocked(repo.deleteTariff).mockReturnValueOnce(
      throwError(() => new Error('falló eliminar tarifa')),
    );
    store.deleteTariff('t-1');
    await vi.waitFor(() => expect(store.tariffsError()).toBe('falló eliminar tarifa'));

    vi.mocked(repo.updateScale).mockReturnValueOnce(
      throwError(() => new Error('falló actualizar escala')),
    );
    store.updateScale({ id: 's-1', form: { fromQuantity: 1, toQuantity: null, price: '1' } });
    await vi.waitFor(() => expect(store.scalesError()).toBe('falló actualizar escala'));

    vi.mocked(repo.deleteScale).mockReturnValueOnce(
      throwError(() => new Error('falló eliminar escala')),
    );
    store.deleteScale('s-1');
    await vi.waitFor(() => expect(store.scalesError()).toBe('falló eliminar escala'));
  });

  it('debe exigir producto para tarifas y escalas', () => {
    const store = setup();
    store.createTariff({ from: '2026-01-01', to: '2026-01-02', price: '1' });
    expect(store.tariffsError()).toBe('Selecciona un producto.');
    store.createScale({ fromQuantity: 1, toQuantity: null, price: '1' });
    expect(store.scalesError()).toBe('Selecciona un producto.');
    store.updateTariff({ id: 't-1', form: { from: '2026-01-01', to: '2026-01-02', price: '1' } });
    store.deleteTariff('t-1');
    store.updateScale({ id: 's-1', form: { fromQuantity: 1, toQuantity: null, price: '1' } });
    store.deleteScale('s-1');
    expect(repo.updateTariff).not.toHaveBeenCalled();
    expect(repo.deleteScale).not.toHaveBeenCalled();
  });
});
