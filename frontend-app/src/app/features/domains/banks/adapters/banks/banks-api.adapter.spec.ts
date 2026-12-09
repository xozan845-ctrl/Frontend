import {
  adaptBankAccountFromBackend,
  adaptBankAccountsFromBackend,
  bankAccountToPayload,
} from './banks-api.adapter';

const BACKEND = {
  id: 'bank-1',
  bank: 'Banco Lafise',
  alias: 'Operativa',
  accountNumber: '123456',
  type: 'ahorro',
  balanceCents: 150050,
};

describe('banks-api.adapter', () => {
  it('normaliza una cuenta con saldo en centavos', () => {
    expect(adaptBankAccountFromBackend(BACKEND)).toEqual({
      id: 'bank-1',
      bank: 'Banco Lafise',
      alias: 'Operativa',
      accountNumber: '123456',
      type: 'ahorro',
      balance: 1500.5,
    });
  });

  it('descarta cuentas inválidas y tolera listas', () => {
    expect(adaptBankAccountFromBackend({ ...BACKEND, type: 'otro' })).toBeNull();
    expect(adaptBankAccountFromBackend({ ...BACKEND, balanceCents: -1 })).toBeNull();
    expect(adaptBankAccountsFromBackend([null, BACKEND])).toHaveLength(1);
    expect(adaptBankAccountsFromBackend('no-array')).toEqual([]);
  });

  it('construye el payload en centavos', () => {
    expect(
      bankAccountToPayload({
        bank: ' Banco ',
        alias: ' Caja ',
        accountNumber: ' 1 ',
        type: 'corriente',
        balance: 12.5,
      }),
    ).toEqual({
      bank: 'Banco',
      alias: 'Caja',
      accountNumber: '1',
      type: 'corriente',
      balanceCents: 1250,
    });
  });
});
