import { adaptFiscalConfigFromBackend, toFiscalConfigPayload } from './fiscal-config.adapter';

describe('fiscal-config.adapter', () => {
  it('normaliza la configuración fiscal del backend', () => {
    const config = adaptFiscalConfigFromBackend({
      empresa_id: 'e-1',
      negocio_id: 'n-1',
      jurisdiccion: 'NI',
      facturacion_electronica: true,
      formato_pdf: true,
      proveedor_electronico: 'simulado',
      ambiente_electronico: 'pruebas',
      certificacion_estado: 'piloto_sin_comprobante',
      emite_comprobante_fiscal: false,
      tasa_iva: 0.15,
      moneda: 'C$',
      moneda_iso: 'NIO',
      locale: 'es-NI',
      zona_horaria: 'America/Managua',
      impuesto_activo: true,
      precios_con_impuesto: true,
      retencion_activa: false,
      tasa_retencion: 0,
    });

    expect(config).toMatchObject({
      companyId: 'e-1',
      businessId: 'n-1',
      eInvoicing: true,
      pdfFormat: true,
      certificationStatus: 'piloto_sin_comprobante',
      vatRate: 0.15,
    });
  });

  it('desempaqueta el envelope { data, meta } de la configuración fiscal', () => {
    expect(
      adaptFiscalConfigFromBackend({
        data: {
          empresa_id: 'e-1',
          jurisdiccion: 'NI',
          tasa_iva: 0.15,
          facturacion_electronica: true,
        },
        meta: {},
      }),
    ).toMatchObject({ companyId: 'e-1', jurisdiction: 'NI', eInvoicing: true, vatRate: 0.15 });
  });

  it('tolera respuestas inválidas y normaliza el payload', () => {
    expect(adaptFiscalConfigFromBackend(null)).toBeNull();
    expect(adaptFiscalConfigFromBackend('x')).toBeNull();
    expect(adaptFiscalConfigFromBackend({ jurisdiccion: 'NI' })).toMatchObject({
      eInvoicing: false,
      provider: 'simulado',
      vatRate: 0,
    });
    expect(adaptFiscalConfigFromBackend({})).toBeNull();
    expect(adaptFiscalConfigFromBackend({ jurisdiccion: 'NI', tasa_iva: '0,15' })?.vatRate).toBe(
      0.15,
    );

    expect(
      toFiscalConfigPayload({
        jurisdiction: 'NI',
        eInvoicing: true,
        pdfFormat: false,
        provider: 'proveedor',
        environment: 'produccion',
        taxActive: true,
        pricesIncludeTax: false,
      }),
    ).toEqual({
      jurisdiccion: 'NI',
      facturacion_electronica: true,
      formato_pdf: false,
      proveedor_electronico: 'proveedor',
      ambiente_electronico: 'produccion',
      impuesto_activo: true,
      precios_con_impuesto: false,
    });
  });
});
