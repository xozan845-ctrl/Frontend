import {
  adaptDeclarationFromBackend,
  adaptDeclarationsFromBackend,
  adaptJurisdictionFromBackend,
  adaptJurisdictionsFromBackend,
  adaptRateFromBackend,
  adaptRatesFromBackend,
  jurisdictionUpdatePayload,
  ratesToPayload,
} from './company-tax.adapter';

const JURISDICTION = {
  codigo_pais: 'ni',
  nombre: 'Nicaragua',
  pais_iso: 'ni',
  subdivision: '',
  moneda: 'C$',
  moneda_iso: 'nio',
  locale: 'es-NI',
  zona_horaria: 'America/Managua',
  tasa_iva: 15,
  tasa_ir: 30,
  periodicidad_declaracion: 'mensual',
  activa: true,
};
const RATE = { codigo: 'IVA15', nombre: 'IVA 15%', tasa: 15, exenta: false, activa: true };
const DOMAIN_RATE = { code: 'IVA15', name: 'IVA 15%', rate: 15, exempt: false, active: true };
const DECLARATION = {
  id: 'decl-1',
  jurisdiccion: 'NI',
  tipo: 'iva',
  periodo_inicio: '2026-11-01',
  periodo_fin: '2026-11-30',
  base_gravada_cents: 100000,
  iva_debitado_cents: 15000,
  iva_credito_cents: 5000,
  iva_a_pagar_cents: 10000,
  ir_a_pagar_cents: 2000,
  cuota_cents: 12000,
  estado: 'generada',
  generada_en: '2026-12-01T00:00:00.000Z',
  presentada_en: '',
};

describe('company-tax.adapter', () => {
  it('normaliza jurisdicciones, tasas y declaraciones', () => {
    expect(adaptJurisdictionFromBackend(JURISDICTION)).toMatchObject({
      code: 'NI',
      countryIso: 'NI',
      currencyIso: 'NIO',
      vatRate: 15,
    });
    expect(adaptRateFromBackend(RATE)).toMatchObject({ code: 'IVA15', rate: 15 });
    expect(adaptDeclarationFromBackend(DECLARATION)).toMatchObject({
      id: 'decl-1',
      vatPayable: 100,
      total: 120,
    });
  });

  it('descarta inválidos y tolera listas', () => {
    expect(adaptJurisdictionFromBackend({ codigo_pais: 'NI' })).toBeNull();
    expect(adaptRateFromBackend({ codigo: 'X' })).toBeNull();
    expect(adaptDeclarationFromBackend({ id: 'x' })).toBeNull();
    expect(adaptJurisdictionsFromBackend([null, JURISDICTION])).toHaveLength(1);
    expect(adaptRatesFromBackend([null, RATE])).toHaveLength(1);
    expect(adaptDeclarationsFromBackend([null, DECLARATION])).toHaveLength(1);
    expect(adaptJurisdictionsFromBackend('no-array')).toEqual([]);
  });

  it('construye payloads en por-mil', () => {
    expect(
      jurisdictionUpdatePayload({
        name: ' Nicaragua ',
        active: true,
        vatRate: 15,
        incomeTaxRate: 30,
      }),
    ).toEqual({ nombre: 'Nicaragua', activa: true, tasa_iva_por_mil: 150, tasa_ir_por_mil: 300 });
    expect(ratesToPayload([DOMAIN_RATE])).toEqual({
      tasas: [
        { codigo: 'IVA15', nombre: 'IVA 15%', tasa_por_mil: 150, exenta: false, activa: true },
      ],
    });
  });
});
