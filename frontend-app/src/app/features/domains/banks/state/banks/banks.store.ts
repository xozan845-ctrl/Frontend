import { withContextIsolation } from '@core/services/context-isolation/context-isolation.functions';
import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  computeBanksSummary,
  createBankAccount,
  updateBankAccount,
} from '../../adapters/banks/banks.adapter';
import { BANKS_REPOSITORY } from '../../repositories/banks.repository';
import type {
  BankAccount,
  BanksMutationResult,
  CreateBankAccountPayload,
} from '../../models/bank.model';
import type { BanksState } from './banks.state';

const initialState: BanksState = {
  accounts: [],
};

function toPayload(account: BankAccount): CreateBankAccountPayload {
  return {
    bank: account.bank,
    alias: account.alias,
    accountNumber: account.accountNumber,
    type: account.type,
    balance: account.balance,
  };
}

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/**
 * Cuentas bancarias del workspace activo (ADR-68) contra
 * `/comercio/bancos-cuentas`. El backend decide el ámbito (empresa o vendedor)
 * según el rol; el saldo total vive en `withComputed`.
 */
export const BanksStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => ({
    summary: computed(() => computeBanksSummary(store.accounts())),
    hasAccounts: computed(() => store.accounts().length > 0),
  })),
  withMethods(
    (
      store,
      repo = inject(BANKS_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async loadAccounts(): Promise<void> {
        try {
          const accounts = await firstValueFrom(repo.listAccounts());
          patchState(store, { accounts });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar las cuentas bancarias.'),
          );
        }
      },

      async addAccount(payload: CreateBankAccountPayload): Promise<BanksMutationResult> {
        const normalized = createBankAccount(payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' };
        }
        try {
          const account = await firstValueFrom(repo.createAccount(toPayload(normalized)));
          patchState(store, { accounts: [account, ...store.accounts()] });
          notificationService.showSuccess('Cuenta bancaria registrada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar la cuenta bancaria.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async updateAccount(
        id: string,
        payload: CreateBankAccountPayload,
      ): Promise<BanksMutationResult> {
        const current = store.accounts().find((account) => account.id === id);
        if (!current) return { ok: false, message: 'La cuenta bancaria no existe.' };
        const normalized = updateBankAccount(current, payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' };
        }
        try {
          const account = await firstValueFrom(repo.updateAccount(id, toPayload(normalized)));
          patchState(store, {
            accounts: store.accounts().map((item) => (item.id === id ? account : item)),
          });
          notificationService.showSuccess('Cuenta bancaria actualizada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar la cuenta bancaria.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async removeAccount(id: string): Promise<BanksMutationResult> {
        try {
          await firstValueFrom(repo.removeAccount(id));
          patchState(store, {
            accounts: store.accounts().filter((account) => account.id !== id),
          });
          notificationService.showSuccess('Cuenta bancaria eliminada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo eliminar la cuenta bancaria.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      /**
       * Ajusta el saldo de una cuenta por una transferencia interna. Actualiza
       * la UI de inmediato y persiste el nuevo saldo. No emite toast de éxito:
       * la operación que lo origina ya notifica al usuario.
       */
      async adjustBalance(id: string, delta: number): Promise<BanksMutationResult> {
        const account = store.accounts().find((item) => item.id === id);
        if (!account) return { ok: false, message: 'La cuenta bancaria no existe.' };
        if (!Number.isFinite(delta)) return { ok: false, message: 'El ajuste no es válido.' };
        const balance = Math.round((account.balance + delta) * 100) / 100;
        if (balance < 0) {
          return {
            ok: false,
            message: 'La cuenta no tiene saldo suficiente para la transferencia.',
          };
        }
        const optimistic: BankAccount = { ...account, balance };
        const replace = (value: BankAccount): BankAccount[] =>
          store.accounts().map((item) => (item.id === id ? value : item));
        patchState(store, { accounts: replace(optimistic) });
        try {
          const saved = await firstValueFrom(repo.updateAccount(id, toPayload(optimistic)));
          patchState(store, { accounts: replace(saved) });
          return { ok: true };
        } catch (error) {
          patchState(store, { accounts: replace(account) });
          const message = describeError(error, 'No se pudo actualizar el saldo de la cuenta.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },
    }),
  ),
  withHooks({
    onInit(store) {
      void store.loadAccounts();
    },
  }),
);
