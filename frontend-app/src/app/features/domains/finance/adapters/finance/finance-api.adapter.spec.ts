import {
  adaptCashClosureFromBackend,
  adaptCashClosuresFromBackend,
  adaptCashMovementFromBackend,
  adaptCashMovementsFromBackend,
  adaptCashTransferFromBackend,
  adaptCashTransfersFromBackend,
  adaptPaymentMethodFromBackend,
  adaptPaymentMethodsFromBackend,
  adaptPettyFundFromBackend,
  adaptPettyMovementFromBackend,
  adaptPettyMovementsFromBackend,
  cashClosureToPayload,
  cashMovementToPayload,
  cashTransferToPayload,
  paymentMethodToPayload,
  pettyFundToPayload,
  pettyMovementToPayload,
} from './finance-api.adapter';

const MOVEMENT = {
  id: 'cash-1',
  date: '2026-01-15',
  createdAt: '2026-01-15T12:00:00.000Z',
  type: 'egreso',
  concept: 'Pago',
  amountCents: 10050,
  currency: 'USD',
  originalAmountCents: 500,
  exchangeRate: 20.1,
  paymentMethod: 'efectivo',
  category: 'gasto',
  source: 'manual',
  status: 'completado',
  reference: 'R-1',
  observations: 'Nota',
  transferId: 'transfer-1',
};

describe('finance-api.adapter', () => {
  it('normaliza movimientos de caja en centavos', () => {
    expect(adaptCashMovementFromBackend(MOVEMENT)).toMatchObject({
      id: 'cash-1',
      amount: 100.5,
      originalAmount: 5,
      exchangeRate: 20.1,
      currency: 'USD',
      transferId: 'transfer-1',
    });
    expect(adaptCashMovementFromBackend({ ...MOVEMENT, status: 'anulado' })?.status).toBe(
      'anulado',
    );
    expect(adaptCashMovementFromBackend({ ...MOVEMENT, amountCents: 0 })).toBeNull();
    expect(adaptCashMovementsFromBackend([null, MOVEMENT])).toHaveLength(1);
    expect(adaptCashMovementsFromBackend('no-array')).toEqual([]);
  });

  it('normaliza métodos de pago', () => {
    expect(
      adaptPaymentMethodFromBackend({
        id: 'method-1',
        name: 'Cheque',
        kind: 'cheque',
        icon: 'money-check',
        active: false,
        createdAt: '2026-01-15T12:00:00.000Z',
      }),
    ).toMatchObject({ id: 'method-1', active: false });
    expect(adaptPaymentMethodFromBackend({ id: 'method-1' })).toBeNull();
    expect(adaptPaymentMethodsFromBackend([null, { id: 'm', name: 'Efectivo' }])).toHaveLength(1);
  });

  it('normaliza cierres de caja', () => {
    expect(
      adaptCashClosureFromBackend({
        id: 'closure-1',
        date: '2026-01-15',
        openingBalanceCents: 1000,
        incomeCents: 500,
        expenseCents: 250,
        expectedBalanceCents: 1250,
        countedBalanceCents: 1200,
        differenceCents: -50,
        movementsCount: 3,
        notes: 'Faltó',
        closedAt: '2026-01-15T20:00:00.000Z',
      }),
    ).toMatchObject({
      openingBalance: 10,
      income: 5,
      expense: 2.5,
      expectedBalance: 12.5,
      countedBalance: 12,
      difference: -0.5,
      movementsCount: 3,
    });
    expect(adaptCashClosureFromBackend({ id: 'closure-1' })).toBeNull();
    expect(adaptCashClosuresFromBackend([null, { id: 'c', date: '2026-01-15' }])).toHaveLength(1);
  });

  it('normaliza caja chica y transferencias', () => {
    expect(
      adaptPettyFundFromBackend({
        amountCents: 100000,
        responsible: 'Karla',
        updatedAt: '2026-01-15T12:00:00.000Z',
      }),
    ).toMatchObject({ amount: 1000, responsible: 'Karla' });
    expect(adaptPettyFundFromBackend(null)).toBeNull();

    expect(
      adaptPettyMovementFromBackend({
        id: 'petty-1',
        date: '2026-01-15',
        type: 'gasto',
        concept: 'Café',
        amountCents: 1000,
        createdAt: '2026-01-15T12:00:00.000Z',
      }),
    ).toMatchObject({ amount: 10, type: 'gasto' });
    expect(adaptPettyMovementFromBackend({ id: 'petty-1' })).toBeNull();
    expect(
      adaptPettyMovementsFromBackend([
        null,
        { id: 'p', date: '2026-01-15', concept: 'x', amountCents: 1 },
      ]),
    ).toHaveLength(1);

    expect(
      adaptCashTransferFromBackend({
        id: 'transfer-1',
        date: '2026-01-15',
        fromId: 'cash',
        fromLabel: 'Caja',
        fromKind: 'cash',
        toId: 'bank-1',
        toLabel: 'BAC',
        toKind: 'bank',
        amountCents: 25000,
        concept: 'Depósito',
        notes: '',
        status: 'completado',
        createdAt: '2026-01-15T12:00:00.000Z',
      }),
    ).toMatchObject({ amount: 250, fromKind: 'cash', toKind: 'bank' });
    expect(
      adaptCashTransferFromBackend({ id: 't', date: '2026-01-15', amountCents: 1 }),
    ).toBeNull();
    expect(
      adaptCashTransfersFromBackend([null, { id: 't', date: '2026-01-15', amountCents: 1 }]),
    ).toEqual([]);
  });

  it('construye payloads en centavos', () => {
    expect(
      cashMovementToPayload({
        date: '2026-01-15',
        type: 'ingreso',
        concept: ' Cobro ',
        amount: 100.5,
        paymentMethod: 'efectivo',
      }),
    ).toMatchObject({
      concept: 'Cobro',
      amountCents: 10050,
      originalAmountCents: 10050,
      category: 'aporte',
      source: 'manual',
    });

    expect(paymentMethodToPayload({ name: ' Cheque ', kind: 'cheque' })).toMatchObject({
      name: 'Cheque',
      active: true,
    });
    expect(cashClosureToPayload({ date: '2026-01-15', countedBalance: 12.5 })).toMatchObject({
      countedBalanceCents: 1250,
    });
    expect(pettyFundToPayload(1000, ' Karla ')).toEqual({
      amountCents: 100000,
      responsible: 'Karla',
    });
    expect(
      pettyMovementToPayload({
        date: '2026-01-15',
        type: 'gasto',
        concept: ' Café ',
        amount: 10,
      }),
    ).toMatchObject({ concept: 'Café', amountCents: 1000 });
    expect(
      cashTransferToPayload({
        date: '2026-01-15',
        fromId: 'cash',
        fromLabel: 'Caja',
        fromKind: 'cash',
        toId: 'bank-1',
        toLabel: 'BAC',
        toKind: 'bank',
        amount: 250,
        concept: ' Depósito ',
      }),
    ).toMatchObject({ amountCents: 25000, concept: 'Depósito' });
  });
});
