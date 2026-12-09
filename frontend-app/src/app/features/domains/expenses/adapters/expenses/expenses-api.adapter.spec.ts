import {
  adaptExpenseFromBackend,
  adaptExpensesFromBackend,
  expenseToPayload,
} from './expenses-api.adapter';

const BACKEND = {
  id: 'expense-1',
  date: '2026-01-15',
  concept: 'Publicidad',
  category: 'publicidad',
  type: 'programado',
  amountCents: 10050,
  paymentMethod: 'transferencia',
  status: 'pendiente',
  includesVat: true,
  irRetentionCents: 500,
  beneficiary: 'Agencia',
  notes: 'Nota',
  scheduledFor: '2026-02-01',
  recurrence: 'mensual',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('expenses-api.adapter', () => {
  it('normaliza un gasto con montos en centavos', () => {
    expect(adaptExpenseFromBackend(BACKEND)).toMatchObject({
      id: 'expense-1',
      amount: 100.5,
      irRetention: 5,
      status: 'pendiente',
      scheduledFor: '2026-02-01',
    });
  });

  it('descarta gastos inválidos y tolera listas', () => {
    expect(adaptExpenseFromBackend({ ...BACKEND, amountCents: 0 })).toBeNull();
    expect(adaptExpenseFromBackend({ ...BACKEND, id: '' })).toBeNull();
    expect(adaptExpensesFromBackend([null, BACKEND])).toHaveLength(1);
    expect(adaptExpensesFromBackend('no-array')).toEqual([]);
  });

  it('construye el payload en centavos', () => {
    expect(
      expenseToPayload({
        date: '2026-01-15',
        concept: ' Publicidad ',
        category: ' publicidad ',
        type: 'inmediato',
        amount: 100.5,
        paymentMethod: 'efectivo',
        includesVat: true,
        irRetention: 5,
        beneficiary: ' Agencia ',
        notes: ' Nota ',
        scheduledFor: '',
        recurrence: '',
      }),
    ).toMatchObject({
      concept: 'Publicidad',
      amountCents: 10050,
      irRetentionCents: 500,
      beneficiary: 'Agencia',
    });
  });
});
