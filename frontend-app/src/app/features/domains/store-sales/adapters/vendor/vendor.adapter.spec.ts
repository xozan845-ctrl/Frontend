import {
  adaptClientFromBackend,
  adaptClientsFromBackend,
  adaptOrderFromBackend,
  adaptOrdersFromBackend,
  adaptVendorOfferFromBackend,
  adaptVendorOfferPageFromBackend,
  adaptVendorProductFromBackend,
  adaptVendorProductsFromBackend,
  normalizeOrderStatus,
} from './vendor.adapter';

describe('vendor.adapter', () => {
  describe('normalizeOrderStatus', () => {
    it('debe normalizar alias, mayúsculas y espacios', () => {
      expect(normalizeOrderStatus('PENDIENTE')).toBe('pendiente');
      expect(normalizeOrderStatus('En Proceso')).toBe('en_proceso');
      expect(normalizeOrderStatus('completada')).toBe('completado');
      expect(normalizeOrderStatus('Cancelada')).toBe('cancelado');
    });

    it('debe caer a pendiente con valores inválidos', () => {
      expect(normalizeOrderStatus(undefined)).toBe('pendiente');
      expect(normalizeOrderStatus(7)).toBe('pendiente');
      expect(normalizeOrderStatus('')).toBe('pendiente');
      expect(normalizeOrderStatus('aprobado')).toBe('pendiente');
    });
  });

  describe('adaptOrderFromBackend', () => {
    it('debe devolver null cuando no hay objeto ni id', () => {
      expect(adaptOrderFromBackend(null)).toBeNull();
      expect(adaptOrderFromBackend('un pedido')).toBeNull();
      expect(adaptOrderFromBackend({ cliente_nombre: 'Sin id' })).toBeNull();
    });

    it('debe tolerar líneas sin id (se descartan) y precios/cantidades inválidos', () => {
      const order = adaptOrderFromBackend({
        id: 'PED-1',
        items: [
          { nombre: 'Producto sin id' },
          { producto_id: 'p-9', cantidad: -3, precio: 'no-es-numero' },
        ],
      });

      expect(order?.lines).toEqual([
        { productId: 'p-9', name: 'Producto', sku: '', unitPrice: 0, quantity: 1 },
      ]);
    });

    it('debe descartar líneas que no son objetos y usar `precio_unitario`', () => {
      const order = adaptOrderFromBackend({
        id: 'PED-4',
        items: ['texto', null, { producto_id: 'p-1', precio_unitario: '99.90', cantidad: 'dos' }],
      });

      expect(order?.lines).toEqual([
        { productId: 'p-1', name: 'Producto', sku: '', unitPrice: 99.9, quantity: 1 },
      ]);
    });

    it('debe usar `cliente_id` suelto cuando no viene el objeto cliente', () => {
      const order = adaptOrderFromBackend({ id: 'PED-2', cliente_id: 9 });

      expect(order?.clientId).toBe('9');
      expect(order?.clientName).toBe('Cliente ocasional');
      expect(order?.lines).toEqual([]);
      expect(order?.notes).toBe('');
    });

    it('debe preferir el nombre del objeto cliente y aceptar notas', () => {
      const order = adaptOrderFromBackend({
        id: 'PED-3',
        cliente: { id: 'cl-9', nombre: 'Salón Vero' },
        notas: 'Pago en efectivo',
      });

      expect(order?.clientName).toBe('Salón Vero');
      expect(order?.notes).toBe('Pago en efectivo');
    });
  });

  describe('adaptClientFromBackend', () => {
    it('debe devolver null sin id y usar correo alternativo', () => {
      expect(adaptClientFromBackend({ codigo: 'CL-1', nombre: 'Sin id' })).toBeNull();
      expect(adaptClientFromBackend('cliente')).toBeNull();
      expect(adaptClientFromBackend({ id: 5, correo: 'a@b.com' })).toEqual({
        id: '5',
        code: '',
        name: 'Cliente',
        phone: '',
        email: 'a@b.com',
      });
    });

    it('debe mapear el contrato de comercio (name/phone/email)', () => {
      expect(
        adaptClientFromBackend({
          id: 'cl-9',
          name: 'Carla López',
          phone: '+505 8765',
          email: 'carla@test.com',
        }),
      ).toEqual({
        id: 'cl-9',
        code: '',
        name: 'Carla López',
        phone: '+505 8765',
        email: 'carla@test.com',
      });
    });
  });

  describe('adaptVendorProductFromBackend', () => {
    it('debe derivar `inStock` de disponible, stock o asumir disponible', () => {
      expect(adaptVendorProductFromBackend({ id: 'p', disponible: false })?.inStock).toBe(false);
      expect(adaptVendorProductFromBackend({ id: 'p', stock: 0 })?.inStock).toBe(false);
      expect(adaptVendorProductFromBackend({ id: 'p' })?.inStock).toBe(true);
    });

    it('debe devolver null sin id y normalizar precio decimal', () => {
      expect(adaptVendorProductFromBackend({ precio: 100 })).toBeNull();
      expect(adaptVendorProductFromBackend('producto')).toBeNull();
      expect(adaptVendorProductFromBackend({ id: 'p', precio: '12,5' })?.price).toBe(12.5);
    });
  });

  describe('ofertas del vendedor', () => {
    it('debe devolver null sin id y mapear el precio absoluto', () => {
      expect(adaptVendorOfferFromBackend(null)).toBeNull();
      expect(adaptVendorOfferFromBackend({ producto_nombre: 'Sin id' })).toBeNull();
      expect(adaptVendorOfferFromBackend({ id: 'of-1', precio_venta: '115.00' })?.salePrice).toBe(
        115,
      );
    });

    it('debe usar valores por defecto cuando faltan campos', () => {
      expect(adaptVendorOfferFromBackend({ id: 'of-1' })).toEqual({
        id: 'of-1',
        storeId: '',
        productId: '',
        sku: '',
        productName: 'Producto',
        basePrice: 0,
        salePrice: 0,
        participacionEmpresaPorcentaje: null,
        stock: 0,
        status: 'activa',
        createdAt: '',
      });
    });

    it('debe paginar con valores por defecto ante una respuesta vacía', () => {
      expect(adaptVendorOfferPageFromBackend({})).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 20,
        pages: 1,
      });
    });

    it('debe tolerar array directo y envelope { data }', () => {
      expect(adaptVendorOfferPageFromBackend([{ id: 'of-1' }]).items).toHaveLength(1);
      expect(
        adaptVendorOfferPageFromBackend({ data: { items: [{ id: 'of-2' }] } }).items,
      ).toHaveLength(1);
    });

    it('debe mapear item_id del backend como producto de la oferta', () => {
      const offer = adaptVendorOfferFromBackend({
        id: 'of-1',
        tienda_id: 't-1',
        item_id: 'item-9',
        producto_nombre: 'Café',
        precio_base: '100.00',
        precio_venta: '115.00',
      });

      expect(offer?.storeId).toBe('t-1');
      expect(offer?.productId).toBe('item-9');
    });
  });

  describe('listas', () => {
    it('debe tolerar respuestas vacías o que no son lista', () => {
      expect(adaptOrdersFromBackend(null)).toEqual([]);
      expect(adaptOrdersFromBackend({ data: 'no-es-lista' })).toEqual([]);
      expect(adaptClientsFromBackend(undefined)).toEqual([]);
      expect(adaptVendorProductsFromBackend({})).toEqual([]);
    });

    it('debe aceptar arrays directos y envelopes { data }', () => {
      expect(adaptOrdersFromBackend([{ id: 'PED-1' }])).toHaveLength(1);
      expect(adaptClientsFromBackend({ data: [{ id: 'cl-1' }] })).toHaveLength(1);
      expect(adaptVendorProductsFromBackend([{ id: 'p-1' }, { sin: 'id' }])).toHaveLength(1);
    });
  });
});
