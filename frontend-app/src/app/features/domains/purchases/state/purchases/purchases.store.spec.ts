import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { PURCHASES_REPOSITORY } from '../../repositories/purchases.repository';
import { DEFAULT_PURCHASE_DOCUMENT_SETTINGS } from '../../constants/purchases.constants';
import type {
  PurchaseDocumentSettings,
  PurchaseOrder,
  PurchaseRecord,
  Supplier,
} from '../../models/purchase.model';
import { PurchasesStore } from './purchases.store';

function localDate(daysAgo = 0): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const BASE_PURCHASE = {
  date: localDate(),
  supplierName: 'Distribuidora',
  paymentMethod: 'efectivo' as const,
  status: 'recibida' as const,
  origin: 'productos' as const,
  costType: 'inventario' as const,
  lines: [{ productId: 'p-1', name: 'Taladro', sku: 'TAL-1', quantity: 2, unitCost: 100 }],
};

const BASE_ORDER = {
  date: localDate(),
  supplierName: 'Distribuidora',
  lines: [{ name: 'Taladro', quantity: 1, unitCost: 100 }],
};

const SUPPLIER: Supplier = {
  id: 'sup-1',
  name: 'Proveedor Uno',
  ruc: '',
  phone: '',
  email: '',
  address: '',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const SAVED_PURCHASE: PurchaseRecord = {
  id: 'purchase-1',
  number: 'C-0001',
  date: localDate(),
  supplierId: null,
  supplierName: 'Distribuidora',
  paymentMethod: 'efectivo',
  status: 'recibida',
  origin: 'productos',
  costType: 'inventario',
  lines: [
    {
      id: 'line-1',
      productId: 'p-1',
      name: 'Taladro',
      sku: 'TAL-1',
      quantity: 2,
      unitCost: 100,
      salePrice: null,
    },
  ],
  subtotal: 200,
  retention: 0,
  total: 200,
  notes: '',
  userName: 'Karla',
  createdAt: `${localDate()}T12:00:00.000Z`,
};

const SAVED_ORDER: PurchaseOrder = {
  id: 'order-1',
  number: 'OC-0001',
  date: localDate(),
  supplierId: null,
  supplierName: 'Distribuidora',
  lines: SAVED_PURCHASE.lines,
  total: 100,
  status: 'pendiente',
  notes: '',
  createdAt: `${localDate()}T12:00:00.000Z`,
};

describe('PurchasesStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listSuppliers: vi.fn(() => of([] as Supplier[])),
    createSupplier: vi.fn(() => of(SUPPLIER)),
    removeSupplier: vi.fn(() => of(undefined)),
    listPurchases: vi.fn(() => of([] as PurchaseRecord[])),
    createPurchase: vi.fn((record: PurchaseRecord) => of(record)),
    createDirectPurchase: vi.fn((record: PurchaseRecord) => of(record)),
    createNewProductPurchase: vi.fn((record: PurchaseRecord) => of(record)),
    cancelPurchase: vi.fn((id: string) =>
      of({ ...SAVED_PURCHASE, id, status: 'anulada' as const }),
    ),
    removePurchase: vi.fn(() => of(undefined)),
    listOrders: vi.fn(() => of([] as PurchaseOrder[])),
    createOrder: vi.fn((order: PurchaseOrder) => of(order)),
    convertOrder: vi.fn((id: string) => of({ ...SAVED_ORDER, id, status: 'convertida' as const })),
    cancelOrder: vi.fn((id: string) => of({ ...SAVED_ORDER, id, status: 'anulada' as const })),
    getDocumentSettings: vi.fn(() => of({ ...DEFAULT_PURCHASE_DOCUMENT_SETTINGS })),
    saveDocumentSettings: vi.fn((settings: PurchaseDocumentSettings) => of(settings)),
  };

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        PurchasesStore,
        { provide: NotificationService, useValue: notification },
        { provide: PURCHASES_REPOSITORY, useValue: repo },
      ],
    });
    const store = TestBed.inject(PurchasesStore);
    // Deja resolver las cargas iniciales del `onInit` antes de mutar.
    await Promise.resolve();
    await Promise.resolve();
    return store;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('arranca vacío con los filtros por defecto y carga del API', async () => {
    const store = await setup();
    expect(store.records()).toEqual([]);
    expect(store.period()).toBe('mes');
    expect(store.status()).toBe('todas');
    expect(store.nextPurchaseNumber()).toBe('C-0001');
    expect(store.nextOrderNumber()).toBe('OC-0001');
    expect(store.kpis().totalCount).toBe(0);
    expect(repo.listPurchases).toHaveBeenCalled();
    expect(repo.listOrders).toHaveBeenCalled();
    expect(repo.getDocumentSettings).toHaveBeenCalled();
  });

  it('carga compras, órdenes y preferencias del API', async () => {
    repo.listPurchases.mockReturnValueOnce(of([SAVED_PURCHASE]));
    repo.listOrders.mockReturnValueOnce(of([SAVED_ORDER]));
    repo.getDocumentSettings.mockReturnValueOnce(
      of({ ...DEFAULT_PURCHASE_DOCUMENT_SETTINGS, headerColor: '#123456' }),
    );
    const store = await setup();

    expect(store.records()).toEqual([SAVED_PURCHASE]);
    expect(store.orders()).toEqual([SAVED_ORDER]);
    expect(store.documentSettings().headerColor).toBe('#123456');
  });

  it('registra compras contra el API y actualiza KPIs', async () => {
    const store = await setup();
    const result = await store.addPurchase({ ...BASE_PURCHASE, userName: 'Karla' });

    expect(result.ok).toBe(true);
    expect(repo.createPurchase).toHaveBeenCalledTimes(1);
    expect(repo.createPurchase.mock.calls[0][0]).toMatchObject({
      number: 'C-0001',
      supplierName: 'Distribuidora',
      total: 200,
      userName: 'Karla',
    });
    expect(store.records()).toHaveLength(1);
    expect(store.records()[0]).toMatchObject({ number: 'C-0001', total: 200 });
    expect(store.kpis().todayTotal).toBe(200);
    expect(store.historyRows()[0].productsLabel).toBe('Taladro');
    expect(store.nextPurchaseNumber()).toBe('C-0002');
  });

  it('rechaza compras inválidas sin llamar al API', async () => {
    const store = await setup();
    const result = await store.addPurchase({ ...BASE_PURCHASE, lines: [] });

    expect(result.ok).toBe(false);
    expect(result.message).toBeDefined();
    expect(store.records()).toHaveLength(0);
    expect(repo.createPurchase).not.toHaveBeenCalled();
  });

  it('expone los derivados de historial, proveedores y órdenes', async () => {
    repo.listSuppliers.mockReturnValueOnce(of([SUPPLIER]));
    const store = await setup();
    await store.addPurchase(BASE_PURCHASE);
    await store.addOrder(BASE_ORDER);

    expect(store.hasRecords()).toBe(true);
    expect(store.hasFilteredRecords()).toBe(true);
    expect(store.hasSuppliers()).toBe(true);
    expect(store.hasOrders()).toBe(true);
    expect(store.isFirstPage()).toBe(true);
    expect(store.isLastPage()).toBe(true);
    expect(store.supplierRows()).toHaveLength(2);
    expect(store.orderRows()).toHaveLength(1);
    expect(store.orderCount()).toBe(1);
  });

  it('rechaza compras directas, productos nuevos y órdenes inválidas', async () => {
    const store = await setup();
    expect(
      (
        await store.addDirectPurchase({
          date: localDate(),
          concept: '',
          costType: 'servicio',
          amount: 50,
          paymentMethod: 'efectivo',
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await store.addNewProductPurchase({
          date: localDate(),
          productName: '',
          paymentMethod: 'efectivo',
          unitCost: 30,
          salePrice: 45,
          quantity: 1,
        })
      ).ok,
    ).toBe(false);
    expect((await store.addOrder({ ...BASE_ORDER, lines: [] })).ok).toBe(false);
    expect(store.records()).toHaveLength(0);
    expect(store.orders()).toHaveLength(0);
  });

  it('registra compra directa, producto nuevo y orden', async () => {
    const store = await setup();

    expect(
      (
        await store.addDirectPurchase({
          date: localDate(),
          concept: 'Mantenimiento',
          costType: 'servicio',
          amount: 50,
          paymentMethod: 'efectivo',
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await store.addNewProductPurchase({
          date: localDate(),
          productName: 'Martillo',
          category: 'Herramientas',
          sku: 'MAR-1',
          paymentMethod: 'efectivo',
          unitCost: 30,
          salePrice: 45,
          quantity: 2,
        })
      ).ok,
    ).toBe(true);
    expect((await store.addOrder(BASE_ORDER)).ok).toBe(true);

    expect(repo.createDirectPurchase).toHaveBeenCalledTimes(1);
    expect(repo.createNewProductPurchase).toHaveBeenCalledTimes(1);
    expect(store.records()).toHaveLength(2);
    expect(store.records().some((record) => record.origin === 'directa')).toBe(true);
    expect(store.records().some((record) => record.origin === 'productos')).toBe(true);
    expect(store.orders()).toHaveLength(1);
    expect(store.nextOrderNumber()).toBe('OC-0002');
  });

  it('convierte órdenes y las anula', async () => {
    repo.listOrders.mockReturnValueOnce(of([SAVED_ORDER]));
    const store = await setup();

    repo.listPurchases.mockReturnValueOnce(of([SAVED_PURCHASE]));
    expect((await store.convertOrderToPurchase('order-1')).ok).toBe(true);
    expect(store.orders()[0].status).toBe('convertida');
    expect(store.records()).toHaveLength(1);

    expect((await store.convertOrderToPurchase('order-1')).ok).toBe(false);

    repo.listOrders.mockReturnValueOnce(of([SAVED_ORDER]));
    await store.loadOrders();
    expect((await store.cancelOrder('order-1')).ok).toBe(true);
    expect(store.orders()[0].status).toBe('anulada');
  });

  it('anula y elimina compras contra el API', async () => {
    const store = await setup();
    await store.addPurchase(BASE_PURCHASE);
    const id = store.records()[0].id;

    expect((await store.cancelPurchase(id)).ok).toBe(true);
    expect(store.records()[0].status).toBe('anulada');
    expect(store.kpis().cancelledCount).toBe(1);

    expect((await store.removePurchase(id)).ok).toBe(true);
    expect(store.records()).toHaveLength(0);
  });

  it('reporta errores al registrar compras y órdenes', async () => {
    const store = await setup();

    repo.createPurchase.mockReturnValueOnce(throwError(() => new Error('falló compra')));
    expect((await store.addPurchase(BASE_PURCHASE)).ok).toBe(false);
    expect(notification.showError).toHaveBeenCalledWith('falló compra');

    repo.createDirectPurchase.mockReturnValueOnce(throwError(() => new Error('falló directa')));
    expect(
      (
        await store.addDirectPurchase({
          date: localDate(),
          concept: 'Mantenimiento',
          costType: 'servicio',
          amount: 50,
          paymentMethod: 'efectivo',
        })
      ).ok,
    ).toBe(false);

    repo.createNewProductPurchase.mockReturnValueOnce(
      throwError(() => new Error('falló producto')),
    );
    expect(
      (
        await store.addNewProductPurchase({
          date: localDate(),
          productName: 'Martillo',
          paymentMethod: 'efectivo',
          unitCost: 30,
          salePrice: 45,
          quantity: 1,
        })
      ).ok,
    ).toBe(false);

    repo.createOrder.mockReturnValueOnce(throwError(() => new Error('falló orden')));
    expect((await store.addOrder(BASE_ORDER)).ok).toBe(false);
  });

  it('reporta errores al anular, convertir y eliminar', async () => {
    repo.listOrders.mockReturnValueOnce(of([SAVED_ORDER]));
    const store = await setup();
    await store.addPurchase(BASE_PURCHASE);
    const purchaseId = store.records()[0].id;

    repo.cancelOrder.mockReturnValueOnce(throwError(() => new Error('falló anular orden')));
    expect((await store.cancelOrder('order-1')).ok).toBe(false);

    repo.convertOrder.mockReturnValueOnce(throwError(() => new Error('falló convertir')));
    expect((await store.convertOrderToPurchase('order-1')).ok).toBe(false);

    repo.cancelPurchase.mockReturnValueOnce(throwError(() => new Error('falló anular compra')));
    expect((await store.cancelPurchase(purchaseId)).ok).toBe(false);

    repo.removePurchase.mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    expect((await store.removePurchase(purchaseId)).ok).toBe(false);
  });

  it('administra proveedores y evita duplicados', async () => {
    const store = await setup();
    expect((await store.addSupplier({ name: '  Proveedor Uno  ' })).ok).toBe(true);
    expect(store.suppliers()[0].name).toBe('Proveedor Uno');
    expect((await store.addSupplier({ name: 'proveedor uno' })).ok).toBe(false);
    expect((await store.addSupplier({ name: '' })).ok).toBe(false);
  });

  it('carga proveedores desde el API y reporta errores', async () => {
    vi.mocked(repo.listSuppliers).mockReturnValueOnce(of([SUPPLIER]));
    const store = await setup();
    await vi.waitFor(() => expect(store.suppliers()).toEqual([SUPPLIER]));

    vi.mocked(repo.listSuppliers).mockReturnValueOnce(throwError(() => new Error('sin red')));
    await store.loadSuppliers();
    expect(store.suppliersError()).toBe('sin red');
    expect(notification.showError).toHaveBeenCalledWith('sin red');
  });

  it('elimina proveedores y reporta errores', async () => {
    vi.mocked(repo.listSuppliers).mockReturnValueOnce(of([SUPPLIER]));
    const store = await setup();
    await vi.waitFor(() => expect(store.suppliers()).toEqual([SUPPLIER]));

    expect((await store.removeSupplier('sup-1')).ok).toBe(true);
    expect(store.suppliers()).toEqual([]);

    vi.mocked(repo.removeSupplier).mockReturnValueOnce(
      throwError(() => new Error('falló eliminar')),
    );
    expect((await store.removeSupplier('sup-1')).ok).toBe(false);
    expect(store.suppliersError()).toBe('falló eliminar');
  });

  it('reporta errores al crear proveedores', async () => {
    const store = await setup();
    vi.mocked(repo.createSupplier).mockReturnValueOnce(throwError(() => new Error('falló crear')));
    const result = await store.addSupplier({ name: 'Nuevo' });
    expect(result.ok).toBe(false);
    expect(store.suppliersError()).toBe('falló crear');
  });

  it('reporta errores de carga de compras, órdenes y documentos', async () => {
    const store = await setup();

    repo.listPurchases.mockReturnValueOnce(throwError(() => new Error('sin compras')));
    await store.loadPurchases();
    expect(notification.showError).toHaveBeenCalledWith('sin compras');

    repo.listOrders.mockReturnValueOnce(throwError(() => new Error('sin órdenes')));
    await store.loadOrders();
    expect(notification.showError).toHaveBeenCalledWith('sin órdenes');

    repo.getDocumentSettings.mockReturnValueOnce(throwError(() => new Error('sin documentos')));
    await store.loadDocumentSettings();
    expect(notification.showError).toHaveBeenCalledWith('sin documentos');
  });

  it('guarda las preferencias de documentos saneadas contra el API', async () => {
    const store = await setup();
    await store.updateDocumentSettings({
      logoSize: 'grande',
      headerColor: '#abcdef',
      matchTableColor: false,
      footerMessage: '  Gracias  ',
      showRuc: false,
      showAddress: true,
      showPhone: false,
    });

    expect(repo.saveDocumentSettings).toHaveBeenCalledWith({
      logoSize: 'grande',
      headerColor: '#ABCDEF',
      matchTableColor: false,
      footerMessage: 'Gracias',
      showRuc: false,
      showAddress: true,
      showPhone: false,
    });
    expect(store.documentSettings()).toEqual({
      logoSize: 'grande',
      headerColor: '#ABCDEF',
      matchTableColor: false,
      footerMessage: 'Gracias',
      showRuc: false,
      showAddress: true,
      showPhone: false,
    });
  });

  it('reporta errores al guardar preferencias de documentos', async () => {
    const store = await setup();
    repo.saveDocumentSettings.mockReturnValueOnce(throwError(() => new Error('falló guardar')));
    await store.updateDocumentSettings({ ...DEFAULT_PURCHASE_DOCUMENT_SETTINGS });
    expect(notification.showError).toHaveBeenCalledWith('falló guardar');
  });

  it('filtra, busca y pagina el historial', async () => {
    const store = await setup();
    for (let index = 1; index <= 9; index += 1) {
      await store.addPurchase({
        ...BASE_PURCHASE,
        supplierName: `Proveedor ${index}`,
      });
    }
    expect(store.pageCount()).toBe(2);
    expect(store.pagedRows()).toHaveLength(8);
    expect(store.isLastPage()).toBe(false);

    store.nextPage();
    expect(store.currentPage()).toBe(2);
    expect(store.pagedRows()).toHaveLength(1);
    expect(store.isLastPage()).toBe(true);
    store.previousPage();
    expect(store.currentPage()).toBe(1);

    store.setQuery('proveedor 9');
    expect(store.filteredCount()).toBe(1);
    expect(store.pagedRows()[0].supplierName).toBe('Proveedor 9');

    store.clearFilters();
    expect(store.query()).toBe('');
    expect(store.period()).toBe('mes');

    store.setPeriod('año');
    expect(store.period()).toBe('año');
    store.setCustomFrom(localDate());
    expect(store.isCustomPeriod()).toBe(true);
    store.setCustomTo(localDate());
    expect(store.isCustomPeriod()).toBe(true);
    store.setPage(2);
    expect(store.currentPage()).toBe(2);
    store.setStatus('anulada');
    expect(store.filteredCount()).toBe(0);
    store.reset();
    expect(store.records()).toHaveLength(0);
    expect(store.period()).toBe('mes');
  });
});
