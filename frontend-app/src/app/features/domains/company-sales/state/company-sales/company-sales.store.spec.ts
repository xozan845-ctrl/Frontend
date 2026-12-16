import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { OrderResponse } from '../../../orders/public-api';
import {
  CATALOG_PRODUCT_REPOSITORY,
  type CatalogProduct,
  type CatalogProductRepository,
} from '../../../catalog/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { CompanySalesStore } from './company-sales.store';
import {
  COMPANY_ORDERS_SOURCE,
  COMPANY_PORTAL_REPOSITORY,
  type CompanyPortalRepository,
} from '../../repositories/company-portal.repository';
import { createCompanyOrdersSource } from '../../services/company-orders-source/company-orders-source.service';
import { CLIENTS_REPOSITORY } from '../../../clients/public-api';
import type { ClientRecord } from '../../../clients/public-api';
import type { CreateCompanySalePayload } from '../../models/company-sale.model';

const ITEM_ID = '11111111-1111-4111-8111-111111111111';

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function order(overrides: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 'o-1',
    orderNumber: 'ORD-1',
    status: 'pagada',
    total: 300,
    createdAt: isoDaysAgo(0),
    buyerId: 'buyer-1',
    storeId: 'store-1',
    items: [
      {
        ofertaId: 'of-1',
        sku: 'SKU-1',
        name: 'Café',
        quantity: 1,
        unitPrice: 300,
        storeId: 'store-1',
      },
    ],
    ...overrides,
  };
}

function client(overrides: Partial<ClientRecord> = {}): ClientRecord {
  return {
    id: 'client-1',
    name: 'Cliente Uno',
    phone: '',
    email: '',
    company: '',
    source: 'manual',
    createdAt: isoDaysAgo(30),
    ...overrides,
  };
}

function product(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: ITEM_ID,
    companyId: 'empresa-1',
    sku: 'SKU-1',
    name: 'Café',
    description: '',
    category: 'Bebidas',
    basePrice: 150,
    stock: 10,
    status: 'disponible',
    operationalStatus: 'activo',
    cost: 60,
    brand: 'Marca Demo',
    barcode: '',
    unit: 'Unidad (u)',
    allowFractions: false,
    purchaseUnit: 'Igual que la de venta',
    contentAmount: 0,
    contentUnit: 'Sin contenido',
    priceType: 'fijo',
    costType: 'fijo',
    minStock: 2,
    maxStock: null,
    warrantyMonths: null,
    isRawMaterial: false,
    location: '',
    createdAt: isoDaysAgo(30),
    updatedAt: isoDaysAgo(30),
    ...overrides,
  };
}

function payload(overrides: Partial<CreateCompanySalePayload> = {}): CreateCompanySalePayload {
  return {
    client: { mode: 'final', name: 'Consumidor final' },
    lines: [
      {
        id: 'line-1',
        kind: 'product',
        referenceId: ITEM_ID,
        code: 'SKU-1',
        name: 'Café',
        quantity: 2,
        unitPrice: 150,
        subtotal: 300,
      },
    ],
    paymentMethod: 'efectivo',
    date: new Date().toISOString(),
    discountPercent: 0,
    notes: '',
    ...overrides,
  };
}

describe('CompanySalesStore', () => {
  let portalRepo: CompanyPortalRepository;
  let catalogRepo: CatalogProductRepository;
  let clientsRepo: {
    listClients: ReturnType<typeof vi.fn>;
    createClient: ReturnType<typeof vi.fn>;
  };
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const configure = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        CompanySalesStore,
        { provide: COMPANY_PORTAL_REPOSITORY, useValue: portalRepo },
        { provide: COMPANY_ORDERS_SOURCE, useValue: createCompanyOrdersSource(portalRepo) },
        { provide: CATALOG_PRODUCT_REPOSITORY, useValue: catalogRepo },
        { provide: CLIENTS_REPOSITORY, useValue: clientsRepo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CompanySalesStore);
  };

  const setup = () => {
    portalRepo = {
      orders: vi.fn(() => of<OrderResponse[]>([order()])),
      sales: vi.fn(() =>
        of({
          companyId: 'empresa-1',
          sales: [
            {
              orderId: 'o-1',
              sale: 300,
              commission: 30,
              companyAmount: 270,
              status: 'acreditada',
              date: isoDaysAgo(1),
            },
          ],
          pendingCommissions: 0,
        }),
      ),
      stores: vi.fn(() =>
        of([
          {
            id: 'store-1',
            companyId: 'empresa-1',
            ownerUserId: 'u-1',
            sellerId: '',
            name: 'Tienda Norte',
            description: '',
            participationPercentage: 10,
            createdAt: isoDaysAgo(100),
          },
        ]),
      ),
      createStore: vi.fn(),
      createSale: vi.fn(() => of(order({ id: 'o-created', orderNumber: 'ORD-2' }))),
    };
    catalogRepo = {
      list: vi.fn(() => of({ items: [product()], total: 1, page: 1, limit: 20, pages: 1 })),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    clientsRepo = {
      listClients: vi.fn(() => of([client({ buyerId: 'buyer-1', name: 'Cliente BUYER-1' })])),
      createClient: vi.fn(() => of(client({ id: '22222222-2222-4222-8222-222222222222' }))),
    };
    return configure();
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar órdenes, productos, tiendas, estado de cuenta y clientes', async () => {
    const store = setup();

    store.loadOrders();
    store.loadProducts();
    store.loadStores();
    store.loadSales();
    await vi.waitFor(() => expect(store.rows()).toHaveLength(1));

    expect(portalRepo.orders).toHaveBeenCalledWith({ limit: 100 });
    expect(catalogRepo.list).toHaveBeenCalledWith({ limit: 100, status: 'disponible' });
    expect(clientsRepo.listClients).toHaveBeenCalled();
    expect(store.products()).toHaveLength(1);
    expect(store.stores()).toHaveLength(1);
    expect(store.salesAccount()?.sales).toHaveLength(1);
    expect(store.rows()[0]).toMatchObject({
      number: 'ORD-1',
      clientName: 'Cliente BUYER-1',
      providerName: 'Tienda Norte',
      profit: 270,
    });
    expect(store.providerName()).toBe('Tienda Norte');
    expect(store.kpis().monthSales).toBe(300);
  });

  it('debe cargar productos activos y calcular recurrentes con órdenes frecuentes', async () => {
    portalRepo = {
      orders: vi.fn(() =>
        of([
          order({ id: 'o-1', createdAt: isoDaysAgo(60) }),
          order({ id: 'o-2', createdAt: isoDaysAgo(30) }),
          order({ id: 'o-3', createdAt: isoDaysAgo(1) }),
        ]),
      ),
      sales: vi.fn(() => of({ companyId: 'empresa-1', sales: [], pendingCommissions: 0 })),
      stores: vi.fn(() => of([])),
      createStore: vi.fn(),
      createSale: vi.fn(),
    };
    catalogRepo = {
      list: vi.fn(() =>
        of({
          items: [product(), product({ id: 'p-2', status: 'agotado' })],
          total: 2,
          page: 1,
          limit: 20,
          pages: 1,
        }),
      ),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    clientsRepo = { listClients: vi.fn(() => of([])), createClient: vi.fn() };
    const store = configure();

    store.loadOrders();
    store.loadProducts();
    await vi.waitFor(() => expect(store.rows()).toHaveLength(3));

    expect(store.activeProducts()).toHaveLength(1);
    expect(store.recurringClients()).toHaveLength(1);
    expect(store.recurringClients()[0].name).toBe('Cliente BUYER-1');
    expect(store.providerName()).toBe('Mi empresa');
  });

  it('debe registrar una venta real contra el API', async () => {
    const store = setup();

    const result = await store.createSale(payload());

    expect(result.ok).toBe(true);
    expect(portalRepo.createSale).toHaveBeenCalledWith({
      items: [{ itemId: ITEM_ID, quantity: 2 }],
      clientPartId: null,
      paymentMethod: 'efectivo',
      discountPercent: 0,
      notes: '',
      date: expect.any(String),
    });
    expect(notification.showSuccess).toHaveBeenCalledWith('Venta registrada.');
  });

  it('debe enviar el comprador cuando el cliente es una parte válida', async () => {
    const store = setup();
    const result = await store.createSale(
      payload({
        client: {
          mode: 'existing',
          clientId: '22222222-2222-4222-8222-222222222222',
          name: 'Carla',
        },
        paymentMethod: 'separado',
      }),
    );

    expect(result.ok).toBe(true);
    expect(portalRepo.createSale).toHaveBeenCalledWith(
      expect.objectContaining({
        clientPartId: '22222222-2222-4222-8222-222222222222',
        paymentMethod: 'separado',
      }),
    );
  });

  it('debe ignorar un cliente local sin buyerId de parte', async () => {
    const store = setup();
    await store.createSale(
      payload({ client: { mode: 'existing', clientId: 'cc-local', name: 'Pedro' } }),
    );

    expect(portalRepo.createSale).toHaveBeenCalledWith(
      expect.objectContaining({ clientPartId: null }),
    );
  });

  it('debe registrar el cliente rápido y usarlo como parte de la venta', async () => {
    const store = setup();
    clientsRepo.createClient.mockReturnValueOnce(
      of(client({ id: '33333333-3333-4333-8333-333333333333', name: 'Pedro' })),
    );
    const result = await store.createSale(
      payload({
        client: {
          mode: 'quick',
          name: 'Pedro',
          phone: '8888',
          email: 'PEDRO@CORREO.COM',
          company: 'Norte',
        },
      }),
    );

    expect(result.ok).toBe(true);
    expect(clientsRepo.createClient).toHaveBeenCalledWith({
      name: 'Pedro',
      phone: '8888',
      email: 'pedro@correo.com',
      company: 'Norte',
    });
    expect(portalRepo.createSale).toHaveBeenCalledWith(
      expect.objectContaining({ clientPartId: '33333333-3333-4333-8333-333333333333' }),
    );
    expect(store.localClients().some((item) => item.name === 'Pedro')).toBe(true);
  });

  it('debe abortar la venta si falla el alta del cliente rápido', async () => {
    const store = setup();
    clientsRepo.createClient.mockReturnValueOnce(throwError(() => new Error('teléfono duplicado')));
    const result = await store.createSale(payload({ client: { mode: 'quick', name: 'Pedro' } }));

    expect(result).toEqual({ ok: false, message: 'teléfono duplicado' });
    expect(portalRepo.createSale).not.toHaveBeenCalled();
    expect(notification.showError).toHaveBeenCalledWith('teléfono duplicado');
  });

  it('debe tolerar errores al cargar la cartera de clientes', async () => {
    clientsRepo = {
      listClients: vi.fn(() => throwError(() => new Error('sin clientes'))),
      createClient: vi.fn(),
    };
    const store = configure();

    store.loadClients();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(store.localClients()).toEqual([]);
  });

  it('debe rechazar ventas sin productos con oferta activa', async () => {
    const store = setup();
    const result = await store.createSale(
      payload({
        lines: [
          {
            id: 'line-1',
            kind: 'product',
            code: 'SKU-1',
            name: 'Café',
            quantity: 2,
            unitPrice: 150,
            subtotal: 300,
          },
        ],
      }),
    );

    expect(result).toEqual({
      ok: false,
      message: 'La venta requiere productos o servicios con oferta activa.',
    });
    expect(portalRepo.createSale).not.toHaveBeenCalled();
  });

  it('debe reportar el error del API al registrar la venta', async () => {
    const store = setup();
    vi.mocked(portalRepo.createSale).mockReturnValueOnce(throwError(() => new Error('sin oferta')));

    const result = await store.createSale(payload());

    expect(result).toEqual({ ok: false, message: 'sin oferta' });
    expect(notification.showError).toHaveBeenCalledWith('sin oferta');
  });

  it('debe notificar errores al cargar órdenes y productos', async () => {
    portalRepo = {
      orders: vi.fn(() => throwError(() => new Error('falló órdenes'))),
      sales: vi.fn(),
      stores: vi.fn(),
      createStore: vi.fn(),
      createSale: vi.fn(),
    };
    catalogRepo = {
      list: vi.fn(() => throwError(() => new Error('falló catálogo'))),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    };
    clientsRepo = { listClients: vi.fn(() => of([])), createClient: vi.fn() };
    const store = configure();

    store.loadOrders();
    store.loadProducts();
    await vi.waitFor(() => expect(store.error()).toBe('falló catálogo'));

    expect(notification.showError).toHaveBeenCalledWith('falló órdenes');
    expect(notification.showError).toHaveBeenCalledWith('falló catálogo');
    expect(store.loading()).toBe(false);
    expect(store.productsLoading()).toBe(false);
  });

  it('debe usar el mensaje de ventas por defecto al fallar las órdenes', async () => {
    const store = setup();
    vi.mocked(portalRepo.orders).mockReturnValue(throwError(() => new Error('')));

    store.loadOrders();
    await vi.waitFor(() => expect(store.error()).toBe('No se pudieron cargar las ventas.'));

    expect(notification.showError).toHaveBeenCalledWith('No se pudieron cargar las ventas.');
  });

  it('debe tolerar fallos de tiendas y estado de cuenta', async () => {
    portalRepo = {
      orders: vi.fn(() => of([])),
      sales: vi.fn(() => throwError(() => new Error('sin estado'))),
      stores: vi.fn(() => throwError(() => new Error('sin tiendas'))),
      createStore: vi.fn(),
      createSale: vi.fn(),
    };
    catalogRepo = { list: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn() };
    clientsRepo = { listClients: vi.fn(() => of([])), createClient: vi.fn() };
    const store = configure();

    store.loadStores();
    store.loadSales();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(store.stores()).toEqual([]);
    expect(store.salesAccount()).toBeNull();
    expect(store.error()).toBeNull();
  });

  it('debe filtrar, paginar y limpiar filtros', async () => {
    const orders = Array.from({ length: 12 }, (_, index) =>
      order({
        id: `o-${index}`,
        orderNumber: `ORD-${index}`,
        createdAt: isoDaysAgo(index),
        buyerId: `buyer-${index}`,
        status: index === 1 ? 'pendiente' : 'pagada',
      }),
    );
    portalRepo = {
      orders: vi.fn(() => of(orders)),
      sales: vi.fn(() => of({ companyId: 'empresa-1', sales: [], pendingCommissions: 0 })),
      stores: vi.fn(() => of([])),
      createStore: vi.fn(),
      createSale: vi.fn(),
    };
    catalogRepo = { list: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn() };
    clientsRepo = {
      listClients: vi.fn(() =>
        of(
          orders.map((item, index) =>
            client({
              id: `client-${index}`,
              buyerId: item.buyerId,
              name: index === 0 ? 'Carla López' : `Cliente ${index}`,
            }),
          ),
        ),
      ),
      createClient: vi.fn(),
    };
    const store = configure();

    store.loadOrders();
    await vi.waitFor(() => expect(store.rows()).toHaveLength(12));

    store.setCustomFrom('2000-01-01');
    store.setCustomTo('2100-12-31');
    store.setPeriod('custom');

    expect(store.pagedRows()).toHaveLength(10);
    expect(store.pageCount()).toBe(2);
    expect(store.isFirstPage()).toBe(true);
    store.nextPage();
    expect(store.currentPage()).toBe(2);
    expect(store.pagedRows()).toHaveLength(2);
    expect(store.isLastPage()).toBe(true);
    store.previousPage();
    expect(store.currentPage()).toBe(1);

    store.setSearch('carla');
    expect(store.filteredRows()).toHaveLength(1);
    store.setPayment('credit');
    expect(store.filteredRows()).toHaveLength(0);
    store.setPayment('all');
    store.setPeriod('today');
    expect(store.filteredRows()).toHaveLength(1);
    store.setCustomFrom('2026-01-01');
    store.setCustomTo('2026-12-31');
    store.setPeriod('custom');
    expect(store.hasFilters()).toBe(true);
    store.clearFilters();
    expect(store.period()).toBe('month');
    expect(store.payment()).toBe('all');
    expect(store.search()).toBe('');
    expect(store.currentPage()).toBe(1);
    expect(store.hasFilters()).toBe(false);
    expect(store.filteredRows().length).toBeGreaterThan(0);
  });

  it('debe reiniciar los filtros del estado', async () => {
    const store = setup();
    await store.createSale(payload());
    store.setPayment('credit');

    store.reset();

    expect(store.payment()).toBe('all');
    expect(store.search()).toBe('');
    expect(store.lastCreated()).toBeNull();
  });
});
