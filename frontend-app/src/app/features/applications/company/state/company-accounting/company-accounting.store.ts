import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_ACCOUNTING_REPOSITORY } from '../../repositories/company-accounting.repository';
import type {
  CreateAccountPayload,
  CreateJournalPayload,
} from '../../repositories/company-accounting.repository';
import type { AccountingMutationResult } from '../../models/company-accounting.model';
import type { CompanyAccountingState } from './company-accounting.state';

const EMPTY_LEDGER = {
  account: null,
  openingBalance: 0,
  closingBalance: 0,
  movements: [],
} as const;

const initialState: CompanyAccountingState = {
  accounts: [],
  journals: [],
  ledger: { ...EMPTY_LEDGER, movements: [] },
  dashboard: null,
  projections: [],
  breakEven: { cashBreakEven: 0, ordersBreakEven: 0, safetyMargin: [] },
  selectedAccount: '',
  loading: false,
  saving: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Contabilidad y proyecciones de empresa (ADR-23/5C). */
export const CompanyAccountingStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    activeAccounts: computed(() =>
      store.accounts().filter((account) => account.status === 'activa'),
    ),
    totalDebit: computed(
      () =>
        Math.round(store.journals().reduce((sum, journal) => sum + journal.debit, 0) * 100) / 100,
    ),
    totalCredit: computed(
      () =>
        Math.round(store.journals().reduce((sum, journal) => sum + journal.credit, 0) * 100) / 100,
    ),
    alertCount: computed(
      () => store.dashboard()?.alerts.filter((alert) => alert.status === 'alerta').length ?? 0,
    ),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_ACCOUNTING_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        const [
          accountsResult,
          journalsResult,
          dashboardResult,
          projectionsResult,
          breakEvenResult,
        ] = await Promise.allSettled([
          firstValueFrom(repo.listAccounts()),
          firstValueFrom(repo.listJournals()),
          firstValueFrom(repo.getDashboard()),
          firstValueFrom(repo.listProjections()),
          firstValueFrom(repo.getBreakEven()),
        ]);
        if (accountsResult.status === 'rejected' || journalsResult.status === 'rejected') {
          const failed =
            accountsResult.status === 'rejected'
              ? accountsResult.reason
              : journalsResult.status === 'rejected'
                ? journalsResult.reason
                : undefined;
          const message = describeError(failed, 'No se pudo cargar la contabilidad.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
          return;
        }
        const accounts = accountsResult.value;
        const selected = store.selectedAccount() || accounts[0]?.code || '';
        patchState(store, {
          accounts,
          journals: journalsResult.value,
          dashboard: dashboardResult.status === 'fulfilled' ? dashboardResult.value : null,
          projections: projectionsResult.status === 'fulfilled' ? projectionsResult.value : [],
          breakEven:
            breakEvenResult.status === 'fulfilled'
              ? breakEvenResult.value
              : { cashBreakEven: 0, ordersBreakEven: 0, safetyMargin: [] },
          selectedAccount: selected,
          loading: false,
          error: null,
        });
        if (selected) await this.selectAccount(selected);
      },

      async selectAccount(code: string): Promise<void> {
        patchState(store, { selectedAccount: code, loading: true, error: null });
        try {
          const ledger = await firstValueFrom(repo.getLedger(code));
          patchState(store, { ledger, loading: false, error: null });
        } catch (error) {
          const message = describeError(error, 'No se pudo cargar el libro mayor.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      async createAccount(payload: CreateAccountPayload): Promise<AccountingMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const account = await firstValueFrom(repo.createAccount(payload));
          patchState(store, {
            accounts: [account, ...store.accounts()],
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Cuenta creada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo crear la cuenta.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async createJournal(payload: CreateJournalPayload): Promise<AccountingMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const journal = await firstValueFrom(repo.createJournal(payload));
          patchState(store, {
            journals: [journal, ...store.journals()],
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Asiento registrado.');
          if (store.selectedAccount()) await this.selectAccount(store.selectedAccount());
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo crear el asiento.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async annulJournal(id: string): Promise<AccountingMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const journal = await firstValueFrom(repo.annulJournal(id));
          patchState(store, {
            journals: store.journals().map((item) => (item.id === id ? journal : item)),
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Asiento anulado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo anular el asiento.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },
    }),
  ),
);
