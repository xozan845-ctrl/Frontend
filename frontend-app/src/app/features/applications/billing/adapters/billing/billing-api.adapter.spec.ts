import {
  adaptInvoiceFromBackend,
  adaptInvoicesFromBackend,
  emitInvoiceToPayload,
} from './billing-api.adapter';

const BACKEND = {
  id: 'inv-1',
  serie: 'FAC',
  numero: '000001',
  estado: 'emitida',
  base_gravada_cents: 100000,
  iva_cents: 15000,
  total_cents: 115000,
  emitido_en: '2026-01-15T12:00:00.000Z',
  creado_en: '2026-01-15T12:00:00.000Z',
  parte_id: 'parte-1',
  datos_cliente: { razon_social: 'María López', ruc: '001-010101-0001A' },
};

describe('billing-api.adapter', () => {
  it('normaliza un comprobante del API', () => {
    expect(adaptInvoiceFromBackend(BACKEND)).toMatchObject({
      id: 'inv-1',
      number: 'FAC-000001',
      clientName: 'María López',
      clientCode: '001-010101-0001A',
      status: 'emitida',
      subtotal: 1000,
      taxAmount: 150,
      total: 1150,
    });
  });

  it('desempaqueta el envelope { data, meta } del contrato público', () => {
    expect(adaptInvoiceFromBackend({ data: BACKEND, meta: {} })).toMatchObject({
      id: 'inv-1',
      total: 1150,
    });
    expect(adaptInvoicesFromBackend({ data: [BACKEND], meta: {} })).toHaveLength(1);
  });

  it('tolera estados, cliente ausente y listas', () => {
    expect(adaptInvoiceFromBackend({ ...BACKEND, estado: 'anulada' })?.status).toBe('anulada');
    expect(adaptInvoiceFromBackend({ ...BACKEND, datos_cliente: null })?.clientName).toBe(
      'Consumidor final',
    );
    expect(adaptInvoiceFromBackend({ ...BACKEND, emitido_en: '' })?.issuedAt).toBe(
      '2026-01-15T12:00:00.000Z',
    );
    expect(adaptInvoiceFromBackend({ ...BACKEND, id: '' })).toBeNull();
    expect(adaptInvoicesFromBackend([null, BACKEND])).toHaveLength(1);
    expect(adaptInvoicesFromBackend('no-array')).toEqual([]);
  });

  it('construye el payload de emisión', () => {
    expect(
      emitInvoiceToPayload({
        tipo: 'factura',
        orderId: 'o-1',
        clientPartId: null,
        businessName: ' María López ',
        ruc: ' 001-010101-0001A ',
      }),
    ).toEqual({
      tipo: 'factura',
      orden_id: 'o-1',
      parte_id: null,
      razon_social: 'María López',
      ruc: '001-010101-0001A',
    });
  });
});
