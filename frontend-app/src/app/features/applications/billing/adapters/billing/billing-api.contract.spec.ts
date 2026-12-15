import { adaptInvoiceFromBackend } from './billing-api.adapter';

describe('billing-api.contract', () => {
  it('debe normalizar el comprobante real de /finanzas/comprobantes', () => {
    const invoice = adaptInvoiceFromBackend({
      data: {
        id: 'inv-1',
        serie: 'FAC',
        numero: '000001',
        estado: 'emitida',
        base_gravada_cents: 100000,
        iva_cents: 15000,
        total_cents: 115000,
        emitido_en: '2026-12-09T15:00:00.000Z',
        datos_cliente: { razon_social: 'María López' },
      },
      meta: { statusCode: 200 },
    });

    expect(invoice?.id).toBe('inv-1');
    expect(invoice?.number).toBe('FAC-000001');
    expect(invoice?.total).toBe(1150);
  });
});
