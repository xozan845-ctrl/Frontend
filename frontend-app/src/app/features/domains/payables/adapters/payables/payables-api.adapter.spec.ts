import {
  adaptPayableFromBackend,
  adaptPayablesFromBackend,
  payableToPayload,
} from './payables-api.adapter';

const BACKEND = {
  id: 'payable-1',
  supplier: 'Proveedor',
  concept: 'Factura',
  dueDate: '2026-02-01',
  amountCents: 25000,
  status: 'pendiente',
  paidAt: '',
};

describe('payables-api.adapter', () => {
  it('normaliza una cuenta por pagar con monto en centavos', () => {
    expect(adaptPayableFromBackend(BACKEND)).toEqual({
      id: 'payable-1',
      supplier: 'Proveedor',
      concept: 'Factura',
      dueDate: '2026-02-01',
      amount: 250,
      status: 'pendiente',
      paidAt: '',
    });
  });

  it('descarta cuentas inválidas y tolera listas', () => {
    expect(adaptPayableFromBackend({ ...BACKEND, amountCents: 0 })).toBeNull();
    expect(adaptPayableFromBackend({ ...BACKEND, dueDate: '' })).toBeNull();
    expect(adaptPayablesFromBackend([null, BACKEND])).toHaveLength(1);
    expect(adaptPayablesFromBackend('no-array')).toEqual([]);
  });

  it('construye el payload en centavos', () => {
    expect(
      payableToPayload({
        supplier: ' Proveedor ',
        concept: ' Factura ',
        dueDate: '2026-02-01',
        amount: 250,
      }),
    ).toEqual({
      supplier: 'Proveedor',
      concept: 'Factura',
      dueDate: '2026-02-01',
      amountCents: 25000,
    });
  });
});
