import { adaptJurisdictionFromBackend } from './company-tax.adapter';

describe('company-tax.contract', () => {
  it('debe normalizar la jurisdicción real de /finanzas/jurisdicciones', () => {
    const jurisdiction = adaptJurisdictionFromBackend({
      codigo_pais: 'NI',
      nombre: 'Nicaragua',
      pais_iso: 'NI',
      moneda: 'C$',
      moneda_iso: 'NIO',
      tasa_iva: 15,
      tasa_ir: 30,
      activa: true,
    });

    expect(jurisdiction?.code).toBe('NI');
    expect(jurisdiction?.name).toBe('Nicaragua');
  });
});
