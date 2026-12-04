import {
  adaptPackFromBackend,
  adaptPackListFromBackend,
  adaptTaxRegionListFromBackend,
  adaptVerticalListFromBackend,
} from './vertical-pack.adapter';

describe('vertical-pack.adapter', () => {
  it('normaliza verticales desde un envelope', () => {
    const verticals = adaptVerticalListFromBackend({
      data: [{ codigo: 'flota', nombre: 'Flota', modelo_operacion: 'logistica', activo: true }],
    });
    expect(verticals).toEqual([
      { code: 'flota', name: 'Flota', operationModel: 'logistica', active: true },
    ]);
  });

  it('normaliza un pack con capacidades y regiones', () => {
    const pack = adaptPackFromBackend({
      data: {
        codigo: 'pack_farmacia',
        version: 1,
        vertical_codigo: 'farmacia',
        nombre: 'Farmacia',
        descripcion: 'Trazable',
        config: {},
        capacidades: [
          {
            capacidad_codigo: 'inventario_lotes',
            nombre: 'Lotes',
            modulo: 'catalog',
            activo: true,
            config: {},
          },
        ],
        regiones: [
          {
            codigo: 'NI',
            nombre: 'Nicaragua',
            pais_iso: 'NI',
            moneda: 'C$',
            moneda_iso: 'NIO',
            simbolo_moneda: 'C$',
            locale: 'es-NI',
            zona_horaria: 'America/Managua',
            tasa_iva: 0.15,
            tasa_ir: 0.3,
            periodicidad_declaracion: 'MENSUAL',
            documento_fiscal: {},
            perfil: {},
            leyes: {},
            predeterminada: true,
          },
        ],
      },
    });
    expect(pack?.code).toBe('pack_farmacia');
    expect(pack?.capabilities[0].code).toBe('inventario_lotes');
    expect(pack?.regions[0].isDefault).toBe(true);
  });

  it('normaliza listas y descarta elementos sin código', () => {
    expect(
      adaptPackListFromBackend({ data: [{ codigo: 'pack_retail', version: 1 }] }),
    ).toHaveLength(1);
    expect(adaptPackListFromBackend({ data: [{ nombre: 'sin código' }] })).toHaveLength(0);
    expect(
      adaptTaxRegionListFromBackend({ data: [{ codigo: 'NI', nombre: 'Nicaragua' }] }),
    ).toEqual([
      {
        code: 'NI',
        name: 'Nicaragua',
        countryIso: '',
        currency: '',
        currencyIso: '',
        symbol: '',
        locale: 'es-NI',
        timezone: 'America/Managua',
        vatRate: 0,
        irRate: 0,
        filingPeriodicity: '',
        document: {},
        profile: {},
        laws: {},
        isDefault: false,
      },
    ]);
  });
});
