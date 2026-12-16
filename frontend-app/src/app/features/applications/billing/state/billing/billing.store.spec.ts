import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import { CLIENTS_REPOSITORY } from '@domains/clients/public-api';
import { COMPANY_PORTAL_REPOSITORY } from '@domains/company-sales/public-api';
import { BILLING_REPOSITORY } from '../../repositories/billing.repository';
import { BillingStore } from './billing.store';
import type { Invoice } from '../../models/billing.model';

const INVOICE: Invoice = {
  id: 'inv-1',
  number: 'FAC-000001',
  clientId: 'parte-1',
  clientName: 'María López',
  clientCode: '',
  issuedAt: '2026-01-15T12:00:00.000Z',
  dueAt: null,
  paymentTerm: 'contado',
  status: 'emitida',
  lines: [],
  subtotal: 1000,
  discountPercent: 0,
  discountAmount: 0,
  taxAmount: 150,
  total: 1150,
  notes: '',
};

describe('BillingStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const billingRepo = {
    listInvoices: vi.fn(() => of([INVOICE] as Invoice[])),
    emitInvoice: vi.fn(() => of(INVOICE)),
    downloadPdf: vi.fn(() => of(new Blob(['pdf']))),
  };
  const clientsRepo = {
    listClients: vi.fn(() =>
      of([
        {
          id: 'client-1',
          name: 'María López',
          phone: '8888',
          email: 'maria@correo.com',
          company: '',
          source: 'manual' as const,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ]),
    ),
  };
  const catalogRepo = {
    list: vi.fn(() =>
      of({
        items: [
          {
            id: 'p-1',
            companyId: 'empresa-1',
            sku: 'SKU-1',
            name: 'Crema',
            description: '',
            category: 'Cremas',
            basePrice: 480,
            stock: 10,
            status: 'disponible',
            operationalStatus: 'activo',
            cost: 200,
            brand: '',
            barcode: '',
            unit: 'Unidad',
            allowFractions: false,
            purchaseUnit: '',
            contentAmount: 0,
            contentUnit: '',
            priceType: 'fijo',
            costType: 'fijo',
            minStock: 0,
            maxStock: null,
            warrantyMonths: null,
            isRawMaterial: false,
            location: '',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        total: 1,
        page: 1,
        limit: 100,
        pages: 1,
      }),
    ),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };
  const portalRepo = {
    createStore: vi.fn(),
    createSale: vi.fn(() =>
      of({ id: 'o-1', orderNumber: 'ORD-1', status: 'pagada', total: 960, createdAt: '' }),
    ),
    orders: vi.fn(),
    sales: vi.fn(),
    stores: vi.fn(),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        BillingStore,
        { provide: BILLING_REPOSITORY, useValue: billingRepo },
        { provide: CLIENTS_REPOSITORY, useValue: clientsRepo },
        { provide: CATALOG_PRODUCT_REPOSITORY, useValue: catalogRepo },
        { provide: COMPANY_PORTAL_REPOSITORY, useValue: portalRepo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(BillingStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar facturas, clientes y productos', async () => {
    const store = setup();
    await store.load();

    expect(store.invoices()).toEqual([INVOICE]);
    expect(store.clients()[0]).toMatchObject({ name: 'María López', code: 'client-1' });
    expect(store.products()[0]).toMatchObject({ name: 'Crema', price: 480, inStock: true });
    expect(store.hasInvoices()).toBe(true);
    expect(store.categories()).toEqual(['Cremas']);
    expect(store.loading()).toBe(false);
  });

  it('debe buscar y filtrar facturas, clientes y productos', async () => {
    const store = setup();
    await store.load();

    expect(store.invoiceById('inv-1')).toEqual(INVOICE);
    expect(store.invoiceById('missing')).toBeNull();
    expect(store.filterClients('')).toHaveLength(1);
    expect(store.filterClients('maría')).toHaveLength(1);
    expect(store.filterClients('pedro')).toHaveLength(0);
    expect(store.filterProducts('', null)).toHaveLength(1);
    expect(store.filterProducts('crema', 'Cremas')).toHaveLength(1);
    expect(store.filterProducts('crema', 'Otra')).toHaveLength(0);
    expect(store.filterProducts('tinte', null)).toHaveLength(0);
  });

  it('debe emitir una factura creando la orden', async () => {
    const store = setup();
    await store.load();
    const result = await store.emitInvoice({
      client: { id: 'client-1', name: 'María López', code: 'CLI-1', phone: '', email: '' },
      lines: [
        {
          productId: 'p-1',
          productName: 'Crema',
          sku: 'SKU-1',
          unitPrice: 480,
          quantity: 2,
        },
      ],
      discountPercent: 10,
      paymentTerm: 'contado',
    });

    expect(result.ok).toBe(true);
    expect(portalRepo.createSale).toHaveBeenCalledWith({
      items: [{ itemId: 'p-1', quantity: 2 }],
      clientPartId: null,
      paymentMethod: 'efectivo',
      discountPercent: 10,
      notes: '',
      date: expect.any(String),
    });
    expect(billingRepo.emitInvoice).toHaveBeenCalledWith({
      tipo: 'factura',
      orderId: 'o-1',
      clientPartId: null,
      businessName: 'María López',
      ruc: '',
    });
    expect(store.invoices()).toHaveLength(2);
  });

  it('debe rechazar emisiones sin cliente o sin líneas', async () => {
    const store = setup();

    expect(
      await store.emitInvoice({
        client: null as never,
        lines: [],
        discountPercent: 0,
        paymentTerm: 'contado',
      }),
    ).toEqual({ ok: false, message: 'Selecciona un cliente para emitir la factura.' });

    expect(
      await store.emitInvoice({
        client: { id: 'c', name: 'Cliente', code: '', phone: '', email: '' },
        lines: [],
        discountPercent: 0,
        paymentTerm: 'contado',
      }),
    ).toEqual({ ok: false, message: 'Agrega al menos un producto para emitir la factura.' });
  });

  it('debe reportar errores de carga y emisión', async () => {
    billingRepo.listInvoices.mockReturnValueOnce(throwError(() => new Error('sin facturas')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin facturas');

    billingRepo.emitInvoice.mockReturnValueOnce(throwError(() => new Error('sin serie')));
    const result = await store.emitInvoice({
      client: { id: 'c', name: 'Cliente', code: '', phone: '', email: '' },
      lines: [{ productId: 'p-1', productName: 'Crema', sku: 'SKU-1', unitPrice: 1, quantity: 1 }],
      discountPercent: 0,
      paymentTerm: 'contado',
    });
    expect(result).toEqual({ ok: false, message: 'sin serie' });
    expect(notification.showError).toHaveBeenCalledWith('sin serie');
  });
});
