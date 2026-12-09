import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { BANKS_REPOSITORY } from '../../repositories/banks.repository';
import { BanksStore } from './banks.store';
import type { BankAccount } from '../../models/bank.model';

function account(overrides: Partial<BankAccount> = {}): BankAccount {
  return {
    id: 'bank-1',
    bank: 'Banco Lafise',
    alias: 'Operativa',
    accountNumber: '123456',
    type: 'ahorro',
    balance: 1000,
    ...overrides,
  };
}

describe('BanksStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listAccounts: vi.fn(() => of([] as BankAccount[])),
    createAccount: vi.fn((payload: Partial<BankAccount>) => of(account(payload))),
    updateAccount: vi.fn((id: string, payload: Partial<BankAccount>) =>
      of(account({ ...payload, id })),
    ),
    removeAccount: vi.fn(() => of(undefined)),
  };

  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        BanksStore,
        { provide: NotificationService, useValue: notification },
        { provide: BANKS_REPOSITORY, useValue: repo },
      ],
    });
    const store = TestBed.inject(BanksStore);
    await Promise.resolve();
    await Promise.resolve();
    return store;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar las cuentas del API y calcular el resumen', async () => {
    repo.listAccounts.mockReturnValueOnce(of([account({ id: 'saved' })]));
    const store = await setup();

    expect(store.accounts().map((item) => item.id)).toEqual(['saved']);
    expect(store.summary()).toEqual({ totalBalance: 1000, accountsCount: 1 });
    expect(store.hasAccounts()).toBe(true);
  });

  it('debe registrar, actualizar y eliminar cuentas', async () => {
    const store = await setup();

    expect(
      (
        await store.addAccount({
          bank: '  Banco  ',
          alias: '  Caja  ',
          accountNumber: ' 1 ',
          type: 'ahorro',
          balance: 100,
        })
      ).ok,
    ).toBe(true);
    expect(store.accounts()).toHaveLength(1);
    expect(store.summary().totalBalance).toBe(100);
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta bancaria registrada.');

    const id = store.accounts()[0].id;
    expect(
      (
        await store.updateAccount(id, {
          bank: 'Banco',
          alias: 'Caja',
          accountNumber: '1',
          type: 'corriente',
          balance: 250,
        })
      ).ok,
    ).toBe(true);
    expect(store.accounts()[0]).toMatchObject({ type: 'corriente', balance: 250 });
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta bancaria actualizada.');

    expect((await store.removeAccount(id)).ok).toBe(true);
    expect(store.accounts()).toEqual([]);
    expect(notification.showSuccess).toHaveBeenCalledWith('Cuenta bancaria eliminada.');
  });

  it('debe rechazar cuentas inválidas e inexistentes', async () => {
    const store = await setup();

    expect(
      await store.addAccount({
        bank: '',
        alias: '',
        accountNumber: '',
        type: 'ahorro',
        balance: 0,
      }),
    ).toEqual({ ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' });

    await store.addAccount({
      bank: 'Banco',
      alias: 'Alias',
      accountNumber: '1',
      type: 'ahorro',
      balance: 0,
    });
    expect(
      await store.updateAccount(store.accounts()[0].id, {
        bank: 'Banco',
        alias: 'Alias',
        accountNumber: '1',
        type: 'ahorro',
        balance: -5,
      }),
    ).toEqual({ ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' });
    expect(
      await store.updateAccount('missing', {
        bank: 'Banco',
        alias: 'Alias',
        accountNumber: '1',
        type: 'ahorro',
        balance: 0,
      }),
    ).toEqual({ ok: false, message: 'La cuenta bancaria no existe.' });
  });

  it('debe ajustar el saldo solo con una cuenta y un delta válidos', async () => {
    const store = await setup();
    await store.addAccount({
      bank: 'Banco',
      alias: 'Caja',
      accountNumber: '1',
      type: 'ahorro',
      balance: 100,
    });
    const id = store.accounts()[0].id;

    expect(await store.adjustBalance('missing', 10)).toEqual({
      ok: false,
      message: 'La cuenta bancaria no existe.',
    });
    expect(await store.adjustBalance(id, Number.NaN)).toEqual({
      ok: false,
      message: 'El ajuste no es válido.',
    });
    expect(await store.adjustBalance(id, -1500)).toEqual({
      ok: false,
      message: 'La cuenta no tiene saldo suficiente para la transferencia.',
    });
    expect(await store.adjustBalance(id, 25.5)).toEqual({ ok: true });
    expect(repo.updateAccount).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ balance: 125.5 }),
    );
  });

  it('debe revertir el saldo si el API falla', async () => {
    const store = await setup();
    await store.addAccount({
      bank: 'Banco',
      alias: 'Caja',
      accountNumber: '1',
      type: 'ahorro',
      balance: 100,
    });
    const id = store.accounts()[0].id;
    repo.updateAccount.mockReturnValueOnce(throwError(() => new Error('sin red')));

    expect((await store.adjustBalance(id, 50)).ok).toBe(false);
    expect(store.accounts()[0].balance).toBe(100);
    expect(notification.showError).toHaveBeenCalledWith('sin red');
  });

  it('debe reportar errores del API', async () => {
    const store = await setup();

    repo.listAccounts.mockReturnValueOnce(throwError(() => new Error('sin cuentas')));
    await store.loadAccounts();
    expect(notification.showError).toHaveBeenCalledWith('sin cuentas');

    repo.createAccount.mockReturnValueOnce(throwError(() => new Error('falló crear')));
    expect(
      (
        await store.addAccount({
          bank: 'Banco',
          alias: 'Alias',
          accountNumber: '1',
          type: 'ahorro',
          balance: 0,
        })
      ).ok,
    ).toBe(false);

    await store.addAccount({
      bank: 'Banco',
      alias: 'Alias',
      accountNumber: '1',
      type: 'ahorro',
      balance: 0,
    });
    const id = store.accounts()[0].id;

    repo.updateAccount.mockReturnValueOnce(throwError(() => new Error('falló actualizar')));
    expect(
      (
        await store.updateAccount(id, {
          bank: 'Banco',
          alias: 'Alias',
          accountNumber: '1',
          type: 'ahorro',
          balance: 0,
        })
      ).ok,
    ).toBe(false);

    repo.removeAccount.mockReturnValueOnce(throwError(() => new Error('falló eliminar')));
    expect((await store.removeAccount(id)).ok).toBe(false);
  });
});
