import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { withContextIsolation } from '@core/services/context-isolation/context-isolation.functions';
import { computed, effect, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore } from '../../../session/public-api';
import { BANKS_SCOPE_CONFIG } from '@shared/banks/constants/banks-config.tokens';
import {
  computeBanksSummary,
  createBankAccount,
  sanitizeBankAccounts,
  updateBankAccount,
} from '../../adapters/banks/banks.adapter';
import { BANKS_MAX_RECORDS, banksStorageKey } from '../../constants/banks.constants';
import type {
  BankAccount,
  BanksMutationResult,
  CreateBankAccountPayload,
} from '../../models/bank.model';
import type { BanksState } from './banks.state';

const initialState: BanksState = {
  accounts: [],
};

function readStored(storageKey: string): BankAccount[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    return sanitizeBankAccounts(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}

function persist(storageKey: string, accounts: readonly BankAccount[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(accounts));
  } catch {
    // Storage no disponible: las cuentas viven solo en memoria.
  }
}

/**
 * Cuentas bancarias del workspace activo (ADR-68). El scope decide si los
 * datos son de la empresa o de la tienda del vendedor; el saldo total vive en
 * `withComputed` y la persistencia se aísla por tenant/tienda.
 */
export const BanksStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => ({
    summary: computed(() => computeBanksSummary(store.accounts())),
    hasAccounts: computed(() => store.accounts().length > 0),
  })),
  withMethods((store, notificationService = inject(NotificationService)) => ({
    addAccount(payload: CreateBankAccountPayload): BanksMutationResult {
      if (store.accounts().length >= BANKS_MAX_RECORDS) {
        return { ok: false, message: 'Alcanzaste el límite de cuentas bancarias.' };
      }
      const account = createBankAccount(payload);
      if (!account) {
        return { ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' };
      }
      patchState(store, { accounts: [account, ...store.accounts()] });
      notificationService.showSuccess('Cuenta bancaria registrada.');
      return { ok: true };
    },

    updateAccount(id: string, payload: CreateBankAccountPayload): BanksMutationResult {
      const current = store.accounts().find((account) => account.id === id);
      if (!current) return { ok: false, message: 'La cuenta bancaria no existe.' };
      const account = updateBankAccount(current, payload);
      if (!account) {
        return { ok: false, message: 'Revisa banco, alias, número y saldo de la cuenta.' };
      }
      patchState(store, {
        accounts: store.accounts().map((item) => (item.id === id ? account : item)),
      });
      notificationService.showSuccess('Cuenta bancaria actualizada.');
      return { ok: true };
    },

    removeAccount(id: string): void {
      patchState(store, {
        accounts: store.accounts().filter((account) => account.id !== id),
      });
      notificationService.showSuccess('Cuenta bancaria eliminada.');
    },

    /**
     * Ajusta el saldo de una cuenta por una transferencia interna. No emite
     * toast: la operación que lo origina ya notifica al usuario.
     */
    adjustBalance(id: string, delta: number): BanksMutationResult {
      const account = store.accounts().find((item) => item.id === id);
      if (!account) return { ok: false, message: 'La cuenta bancaria no existe.' };
      if (!Number.isFinite(delta)) return { ok: false, message: 'El ajuste no es válido.' };
      const balance = Math.round((account.balance + delta) * 100) / 100;
      if (balance < 0) {
        return { ok: false, message: 'La cuenta no tiene saldo suficiente para la transferencia.' };
      }
      patchState(store, {
        accounts: store.accounts().map((item) => (item.id === id ? { ...item, balance } : item)),
      });
      return { ok: true };
    },
  })),
  withHooks({
    onInit(store) {
      const isolation = inject(ContextIsolationService);
      const config = inject(BANKS_SCOPE_CONFIG);
      const authStore = inject(AuthStore);
      const scopeId =
        config.storageScope === 'company' ? authStore.user()?.tenantId : authStore.user()?.storeId;
      const storageKey = isolation.storageKey(banksStorageKey(config.storageScope, scopeId));
      const stored = readStored(storageKey);
      if (stored.length > 0) patchState(store, { accounts: stored });

      effect(() => isolation.persistFor(storageKey, () => persist(storageKey, store.accounts())));
    },
  }),
);
