import { adaptCapabilityManifestFromBackend } from './capability-manifest.adapter';

describe('adaptCapabilityManifestFromBackend', () => {
  it('normaliza el manifiesto snake_case y aplana features activas', () => {
    const manifest = adaptCapabilityManifestFromBackend({
      data: {
        empresa_id: 'e-1',
        negocio_id: 'n-1',
        vertical_id: 'belleza',
        pack: {
          codigo: 'pack_belleza',
          version: 1,
          nombre: 'Belleza',
          config: { modelo: 'agenda' },
        },
        region_tributaria: {
          codigo: 'NI',
          nombre: 'Nicaragua',
          pais_iso: 'NI',
          moneda: 'C$',
          moneda_iso: 'NIO',
          simbolo_moneda: 'C$',
          locale: 'es-NI',
          zona_horaria: 'America/Managua',
          tasa_iva: 0.15,
          documento_fiscal: {},
          features: ['finanzas.facturacion'],
        },
        modelos: [
          {
            codigo: 'servicios_agendados',
            nombre: 'Servicios agendados',
            descripcion: '',
            config: {},
          },
        ],
        capacidades: [
          {
            codigo: 'agenda_recursos',
            nombre: 'Agenda',
            modulo: 'scheduling',
            activo: true,
            config: {},
            features: ['agenda.citas', 'agenda.recursos'],
          },
          {
            codigo: 'inventario_lotes',
            nombre: 'Lotes',
            modulo: 'catalog',
            activo: false,
            config: {},
            features: ['inventario.lotes'],
          },
        ],
        features: ['agenda.citas'],
      },
    });

    expect(manifest).not.toBeNull();
    expect(manifest?.companyId).toBe('e-1');
    expect(manifest?.businessId).toBe('n-1');
    expect(manifest?.verticalId).toBe('belleza');
    expect(manifest?.pack?.code).toBe('pack_belleza');
    expect(manifest?.region?.currencyIso).toBe('NIO');
    expect(manifest?.features).toEqual(['agenda.citas', 'agenda.recursos', 'finanzas.facturacion']);
    expect(manifest?.capabilities).toHaveLength(2);
    expect(manifest?.models[0].code).toBe('servicios_agendados');
  });

  it('devuelve null sin empresa', () => {
    expect(adaptCapabilityManifestFromBackend({ data: {} })).toBeNull();
    expect(adaptCapabilityManifestFromBackend(null)).toBeNull();
  });

  it('tolera respuestas planas y features declaradas', () => {
    const manifest = adaptCapabilityManifestFromBackend({
      empresa_id: 'e-2',
      features: ['catalogo.items'],
      capacidades: [],
      modelos: [],
    });
    expect(manifest?.features).toEqual(['catalogo.items']);
  });

  it('tolera un manifiesto mínimo sin pack, región ni relaciones', () => {
    const manifest = adaptCapabilityManifestFromBackend({ empresa_id: 'e-3' });

    expect(manifest).toMatchObject({
      companyId: 'e-3',
      capabilities: [],
      models: [],
      features: [],
    });
    expect(manifest?.pack).toBeUndefined();
    expect(manifest?.region).toBeUndefined();
    expect(manifest?.businessId).toBeUndefined();
    expect(manifest?.verticalId).toBeUndefined();
  });

  it('descarta capacidades, modelos, pack y región inválidos', () => {
    const manifest = adaptCapabilityManifestFromBackend({
      data: {
        empresa_id: 'e-4',
        negocio_id: '',
        vertical_id: '',
        pack: { nombre: 'sin código' },
        region_tributaria: { nombre: 'sin código' },
        capacidades: [null, {}, { codigo: 'x', activo: false }],
        modelos: [null, {}, { codigo: 'm' }],
      },
    });

    expect(manifest?.capabilities).toHaveLength(1);
    expect(manifest?.capabilities[0].active).toBe(false);
    expect(manifest?.models).toHaveLength(1);
    expect(manifest?.pack).toBeUndefined();
    expect(manifest?.region).toBeUndefined();
    expect(manifest?.businessId).toBeUndefined();
    expect(manifest?.verticalId).toBeUndefined();
  });
});
