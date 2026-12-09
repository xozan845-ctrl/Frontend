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
  computePayablesSummary,
  createPayableRecord,
  isPayableOverdue,
  todayDate,
} from '../../adapters/payables/payables.adapter';
import { PAYABLES_REPOSITORY } from '../../repositories/payables.repository';
import type { CreatePayablePayload, PayablesMutationResult } from '../../models/payables.model';
import type { PayablesState } from './payables.state';

const initialState: PayablesState = {
  records: [],
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/**
 * Cuentas por pagar del workspace activo (ADR-67) contra
 * `/comercio/cuentas-por-pagar`. El backend decide el ámbito (empresa o
 * vendedor); los totales y vencimientos viven en `withComputed`.
 */
export const PayablesStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => ({
    rows: computed(() => {
      const today = todayDate();
      return store.records().map((record) => ({
        ...record,
        overdue: isPayableOverdue(record, today),
      }));
    }),
    summary: computed(() => computePayablesSummary(store.records())),
    hasRecords: computed(() => store.records().length > 0),
  })),
  withMethods(
    (
      store,
      repo = inject(PAYABLES_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async loadPayables(): Promise<void> {
        try {
          const records = await firstValueFrom(repo.listPayables());
          patchState(store, { records });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar las cuentas por pagar.'),
          );
        }
      },

      async addPayable(payload: CreatePayablePayload): Promise<PayablesMutationResult> {
        const normalized = createPayableRecord(payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa proveedor, concepto, vencimiento e importe.' };
        }
        try {
          const record = await firstValueFrom(
            repo.createPayable({
              supplier: normalized.supplier,
              concept: normalized.concept,
              dueDate: normalized.dueDate,
              amount: normalized.amount,
            }),
          );
          patchState(store, { records: [record, ...store.records()] });
          notificationService.showSuccess('Cuenta por pagar registrada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar la cuenta por pagar.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async markPaid(id: string): Promise<PayablesMutationResult> {
        try {
          const record = await firstValueFrom(repo.payPayable(id));
          patchState(store, {
            records: store.records().map((item) => (item.id === id ? record : item)),
          });
          notificationService.showSuccess('Cuenta marcada como pagada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo marcar la cuenta como pagada.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async removePayable(id: string): Promise<PayablesMutationResult> {
        try {
          await firstValueFrom(repo.removePayable(id));
          patchState(store, {
            records: store.records().filter((record) => record.id !== id),
          });
          notificationService.showSuccess('Cuenta por pagar eliminada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo eliminar la cuenta por pagar.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },
    }),
  ),
  withHooks({
    onInit(store) {
      void store.loadPayables();
    },
  }),
);
