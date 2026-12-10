import { adaptFiscalConfigFromBackend } from './fiscal-config.adapter';

describe('fiscal-config.contract', () => {
  it('debe interpretar la respuesta de /finanzas/configuracion-fiscal', () => {
    const config = adaptFiscalConfigFromBackend({
      empresa_id: 'empresa-demo',
      jurisdiccion: 'NI',
      facturacion_electronica: false,
      formato_pdf: false,
      proveedor_electronico: 'simulado',
      ambiente_electronico: 'pruebas',
      certificacion_estado: 'no_aplica',
      emite_comprobante_fiscal: false,
      tasa_iva: 0.15,
      moneda: 'C$',
      moneda_iso: 'NIO',
      locale: 'es-NI',
      zona_horaria: 'America/Managua',
      impuesto_activo: false,
      precios_con_impuesto: true,
      retencion_activa: false,
      tasa_retencion: 0,
    });

    expect(config?.jurisdiction).toBe('NI');
    expect(config?.vatRate).toBe(0.15);
    expect(config?.eInvoicing).toBe(false);
  });
});
