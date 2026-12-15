import {
  adaptAccountFromBackend,
  adaptAccountsFromBackend,
  adaptBreakEvenFromBackend,
  adaptDashboardFromBackend,
  adaptJournalFromBackend,
  adaptJournalsFromBackend,
  adaptLedgerBookFromBackend,
  adaptProjectionsFromBackend,
  journalToPayload,
} from './company-accounting.adapter';

const ACCOUNT = {
  codigo: '1101',
  nombre: 'Caja',
  tipo: 'ACTIVO',
  naturaleza: 'DEUDORA',
  nivel: 3,
  estado: 'activa',
};
const JOURNAL = {
  id: 'j-1',
  fecha: '2026-12-09',
  concepto: 'Aporte',
  tipo: 'MANUAL',
  moneda: 'NIO',
  estado: 'registrado',
  creado_por: 'u-1',
  creado_en: '2026-12-09T12:00:00.000Z',
  debe_cents: 10000,
  haber_cents: 10000,
  detalles: [{ cuenta_codigo: '1101', debe_cents: 10000, haber_cents: 0 }],
};

describe('company-accounting.adapter', () => {
  it('normaliza cuentas, asientos, libro y tablero', () => {
    expect(adaptAccountFromBackend(ACCOUNT)).toMatchObject({ code: '1101', name: 'Caja' });
    expect(adaptJournalFromBackend(JOURNAL)).toMatchObject({ id: 'j-1', debit: 100 });
    expect(
      adaptLedgerBookFromBackend({
        cuenta: ACCOUNT,
        saldo_inicial_cents: 0,
        saldo_final_cents: 10000,
        movimientos: [{ fecha: '2026-12-09', concepto: 'Aporte', debe_cents: 10000 }],
      }),
    ).toMatchObject({ closingBalance: 100, movements: [{ debit: 100 }] });
    expect(
      adaptDashboardFromBackend({
        periodo: '2026-12',
        kpis: {
          periodo: '2026-12',
          gmv_cents: 230000,
          pedidos_pagados: 1,
          ingresos_comisiones_cents: 27600,
        },
        alertas: [{ capa: 'caja', estado: 'alerta', indicador: 'margen', accion: 'revisar' }],
      }),
    ).toMatchObject({ period: '2026-12', kpis: { gmv: 2300, commissionIncome: 276 } });
    expect(
      adaptProjectionsFromBackend([{ id: 'p-1', nombre: 'Plan', horizonte_meses: 12 }]),
    ).toHaveLength(1);
    expect(
      adaptBreakEvenFromBackend({
        punto_equilibrio_caja_cents: 100000,
        pedidos_equilibrio_caja: 20,
      }),
    ).toMatchObject({
      cashBreakEven: 1000,
      ordersBreakEven: 20,
    });
  });

  it('desempaqueta el envelope { data, meta } del contrato público', () => {
    const ledger = {
      cuenta: ACCOUNT,
      saldo_inicial_cents: 0,
      saldo_final_cents: 10000,
      movimientos: [{ fecha: '2026-12-09', concepto: 'Aporte', debe_cents: 10000 }],
    };
    const dashboard = {
      periodo: '2026-12',
      kpis: { periodo: '2026-12', gmv_cents: 230000, pedidos_pagados: 1 },
      alertas: [],
    };

    expect(adaptAccountFromBackend({ data: ACCOUNT, meta: {} })).toMatchObject({
      code: '1101',
    });
    expect(adaptAccountsFromBackend({ data: [ACCOUNT], meta: {} })).toHaveLength(1);
    expect(adaptJournalFromBackend({ data: JOURNAL, meta: {} })).toMatchObject({ id: 'j-1' });
    expect(adaptJournalsFromBackend({ data: [JOURNAL], meta: {} })).toHaveLength(1);
    expect(adaptLedgerBookFromBackend({ data: ledger, meta: {} })).toMatchObject({
      closingBalance: 100,
    });
    expect(adaptDashboardFromBackend({ data: dashboard, meta: {} })).toMatchObject({
      period: '2026-12',
      kpis: { gmv: 2300 },
    });
    expect(
      adaptProjectionsFromBackend({
        data: [{ id: 'p-1', nombre: 'Plan', horizonte_meses: 12 }],
        meta: {},
      }),
    ).toHaveLength(1);
    expect(
      adaptBreakEvenFromBackend({
        data: {
          punto_equilibrio_caja_cents: 100000,
          pedidos_equilibrio_caja: 20,
          margen_seguridad_por_mes: [{ mes: 1, margen_seguridad: -5.68 }],
        },
        meta: {},
      }),
    ).toEqual({
      cashBreakEven: 1000,
      ordersBreakEven: 20,
      safetyMargin: [-5.68],
    });
  });

  it('tolera inválidos y listas', () => {
    expect(adaptAccountFromBackend({ codigo: '1101' })).toBeNull();
    expect(adaptJournalFromBackend({ id: 'j-1' })).toBeNull();
    expect(adaptDashboardFromBackend(null)).toBeNull();
    expect(adaptAccountsFromBackend([null, ACCOUNT])).toHaveLength(1);
    expect(adaptJournalsFromBackend([null, JOURNAL])).toHaveLength(1);
    expect(adaptProjectionsFromBackend('no-array')).toEqual([]);
    expect(adaptAccountFromBackend(null)).toBeNull();
    expect(adaptJournalFromBackend({ id: 'j-1', concepto: 'X' })?.lines).toEqual([]);
    expect(adaptLedgerBookFromBackend(null)).toMatchObject({ account: null, movements: [] });
    expect(adaptBreakEvenFromBackend(null)).toEqual({
      cashBreakEven: 0,
      ordersBreakEven: 0,
      safetyMargin: [],
    });
    expect(adaptDashboardFromBackend({ kpis: {} })?.alerts).toEqual([]);
    expect(adaptProjectionsFromBackend([{ id: 'p-1' }])).toEqual([]);
  });

  it('construye el asiento de partida doble', () => {
    expect(
      journalToPayload({
        date: '2026-12-09',
        concept: ' Aporte ',
        debitAccount: '1101',
        creditAccount: '3101',
        amount: 100,
      }),
    ).toEqual({
      concepto: 'Aporte',
      fecha: '2026-12-09',
      tipo: 'MANUAL',
      detalles: [
        { cuenta_codigo: '1101', debe_cents: 10000, haber_cents: 0 },
        { cuenta_codigo: '3101', debe_cents: 0, haber_cents: 10000 },
      ],
    });
  });
});
