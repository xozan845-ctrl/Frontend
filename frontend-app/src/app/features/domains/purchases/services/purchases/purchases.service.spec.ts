import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PurchasesService } from './purchases.service';
import { environment } from '../../../../../../environments/environment';
import type { PurchaseOrder, PurchaseRecord } from '../../models/purchase.model';

const BASE = 'https://api.test';

const backendPurchase = (overrides: Record<string, unknown> = {}) => ({
  id: 'purchase-1',
  number: 'C-0001',
  date: '2026-01-15',
  supplierId: 'sup-1',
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
      quantity: 1,
      unitCostCents: 10000,
      salePriceCents: null,
    },
  ],
  retentionCents: 0,
  notes: '',
  userName: '',
  createdAt: '2026-01-15T12:00:00.000Z',
  ...overrides,
});

const domainPurchase: PurchaseRecord = {
  id: 'purchase-1',
  number: 'C-0001',
  date: '2026-01-15',
  supplierId: 'sup-1',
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
      quantity: 1,
      unitCost: 100,
      salePrice: null,
    },
  ],
  subtotal: 100,
  retention: 0,
  total: 100,
  notes: '',
  userName: '',
  createdAt: '2026-01-15T12:00:00.000Z',
};

const domainOrder: PurchaseOrder = {
  id: 'order-1',
  number: 'OC-0001',
  date: '2026-01-15',
  supplierId: 'sup-1',
  supplierName: 'Distribuidora',
  lines: domainPurchase.lines,
  total: 100,
  status: 'pendiente',
  notes: '',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('PurchasesService', () => {
  let service: PurchasesService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PurchasesService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    environment.apiUrl = 'https://api.test';
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe listar, crear y eliminar proveedores', () => {
    build();

    service.listSuppliers().subscribe();
    httpMock
      .expectOne(`${BASE}/comercio/proveedores`)
      .flush([{ id: 'sup-1', name: 'Distribuidora' }]);

    service.createSupplier({ name: ' Distribuidora ' }).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/proveedores`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({ name: 'Distribuidora' });
    create.flush({ id: 'sup-1', name: 'Distribuidora' });

    service.removeSupplier('sup-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/proveedores/sup-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe listar y registrar compras', () => {
    build();
    let purchases: PurchaseRecord[] = [];
    service.listPurchases().subscribe((result) => (purchases = result));
    httpMock.expectOne(`${BASE}/comercio/compras`).flush([backendPurchase()]);
    expect(purchases).toHaveLength(1);

    service.createPurchase(domainPurchase).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/compras`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      number: 'C-0001',
      lines: [{ unitCostCents: 10000 }],
    });
    create.flush(backendPurchase());

    service.createDirectPurchase(domainPurchase).subscribe();
    const direct = httpMock.expectOne(`${BASE}/comercio/compras/directas`);
    expect(direct.request.body).toMatchObject({ concept: 'Taladro', amountCents: 10000 });
    direct.flush(backendPurchase({ origin: 'directa' }));

    service.createNewProductPurchase(domainPurchase).subscribe();
    const product = httpMock.expectOne(`${BASE}/comercio/compras/producto-nuevo`);
    expect(product.request.body).toMatchObject({ productName: 'Taladro', quantity: 1 });
    product.flush(backendPurchase());
  });

  it('debe anular y eliminar compras', () => {
    build();

    service.cancelPurchase('purchase-1').subscribe();
    const cancel = httpMock.expectOne(`${BASE}/comercio/compras/purchase-1/anular`);
    expect(cancel.request.method).toBe('POST');
    cancel.flush(backendPurchase({ status: 'anulada' }));

    service.removePurchase('purchase-1').subscribe();
    const remove = httpMock.expectOne(`${BASE}/comercio/compras/purchase-1`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe listar, crear, convertir y anular órdenes', () => {
    build();
    const backendOrder = { ...backendPurchase(), number: 'OC-0001' };

    service.listOrders().subscribe();
    httpMock.expectOne(`${BASE}/comercio/ordenes-compra`).flush([backendOrder]);

    service.createOrder(domainOrder).subscribe();
    const create = httpMock.expectOne(`${BASE}/comercio/ordenes-compra`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toMatchObject({
      number: 'OC-0001',
      lines: [{ unitCostCents: 10000 }],
    });
    create.flush(backendOrder);

    service.convertOrder('order-1').subscribe();
    const convert = httpMock.expectOne(`${BASE}/comercio/ordenes-compra/order-1/convertir`);
    expect(convert.request.method).toBe('POST');
    convert.flush({ ...backendOrder, status: 'convertida' });

    service.cancelOrder('order-1').subscribe();
    const cancel = httpMock.expectOne(`${BASE}/comercio/ordenes-compra/order-1/anular`);
    expect(cancel.request.method).toBe('POST');
    cancel.flush({ ...backendOrder, status: 'anulada' });
  });

  it('debe cargar y guardar la configuración de documentos', () => {
    build();
    const settings = {
      logoSize: 'grande' as const,
      headerColor: '#ABCDEF',
      matchTableColor: false,
      footerMessage: '',
      showRuc: true,
      showAddress: true,
      showPhone: true,
    };

    service.getDocumentSettings().subscribe();
    httpMock.expectOne(`${BASE}/comercio/configuracion-documentos`).flush(settings);

    service.saveDocumentSettings(settings).subscribe();
    const save = httpMock.expectOne(`${BASE}/comercio/configuracion-documentos`);
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual(settings);
    save.flush(settings);
  });

  it('debe traducir errores y rechazar respuestas inválidas', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];

    service.listSuppliers().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/proveedores`).flush('boom', boom);

    service
      .createSupplier({ name: 'Proveedor' })
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/proveedores`).flush({ name: 'sin id' });

    service.removeSupplier('sup-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/proveedores/sup-1`).flush('boom', boom);

    service.listPurchases().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/compras`).flush('boom', boom);

    service
      .createPurchase(domainPurchase)
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/compras`).flush({ number: 'sin líneas' });

    service
      .cancelPurchase('purchase-1')
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/compras/purchase-1/anular`).flush('boom', boom);

    service
      .removePurchase('purchase-1')
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/compras/purchase-1`).flush('boom', boom);

    service.listOrders().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/ordenes-compra`).flush('boom', boom);

    service.createOrder(domainOrder).subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/ordenes-compra`).flush({ number: 'sin líneas' });

    service.convertOrder('order-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/ordenes-compra/order-1/convertir`).flush({ number: 'x' });

    service.cancelOrder('order-1').subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/ordenes-compra/order-1/anular`).flush({ number: 'x' });

    service.getDocumentSettings().subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/configuracion-documentos`).flush('boom', boom);

    service
      .saveDocumentSettings({
        logoSize: 'mediano',
        headerColor: '#0055FF',
        matchTableColor: true,
        footerMessage: '',
        showRuc: true,
        showAddress: true,
        showPhone: true,
      })
      .subscribe({ error: (err: Error) => errors.push(err.message) });
    httpMock.expectOne(`${BASE}/comercio/configuracion-documentos`).flush('boom', boom);

    expect(errors).toEqual([
      'No se pudieron cargar los proveedores.',
      'No se pudo interpretar el proveedor.',
      'No se pudo eliminar el proveedor.',
      'No se pudieron cargar las compras.',
      'No se pudo interpretar la compra.',
      'No se pudo anular la compra.',
      'No se pudo eliminar la compra.',
      'No se pudieron cargar las órdenes.',
      'No se pudo interpretar la orden.',
      'No se pudo interpretar la orden.',
      'No se pudo interpretar la orden.',
      'No se pudieron cargar las preferencias de documentos.',
      'No se pudieron guardar las preferencias de documentos.',
    ]);
  });
});
