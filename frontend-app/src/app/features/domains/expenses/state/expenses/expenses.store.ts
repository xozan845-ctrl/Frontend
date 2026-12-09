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
import { AuthStore } from '../../../session/public-api';
import {
  computeExpensesSummary,
  createExpenseRecord,
  filterExpenses,
  updateExpenseRecord,
} from '../../adapters/expenses/expenses.adapter';
import { EXPENSE_CATEGORIES, EXPENSES_PAGE_SIZE } from '../../constants/expenses.constants';
import { EXPENSES_REPOSITORY } from '../../repositories/expenses.repository';
import type {
  CreateExpensePayload,
  ExpenseRecord,
  ExpenseType,
  ExpensesMutationResult,
} from '../../models/expense.model';
import type { ExpensesState } from './expenses.state';

const initialState: ExpensesState = {
  records: [],
  tab: 'all',
  type: 'all',
  statusFilter: 'all',
  category: 'all',
  search: '',
  page: 1,
};

function toPayload(record: ExpenseRecord): CreateExpensePayload {
  return {
    date: record.date,
    concept: record.concept,
    category: record.category,
    type: record.type,
    amount: record.amount,
    paymentMethod: record.paymentMethod,
    includesVat: record.includesVat,
    irRetention: record.irRetention,
    beneficiary: record.beneficiary,
    notes: record.notes,
    scheduledFor: record.scheduledFor,
    recurrence: record.recurrence,
  };
}

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/**
 * Gastos del workspace de empresa (ADR-72) contra `/comercio/gastos`. Extiende
 * el ledger con tipo, estado, beneficiario, impuestos y recurrencia; los
 * derivados viven en `withComputed`.
 */
export const ExpensesStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => {
    const auth = inject(AuthStore);
    const categories = computed(() => {
      const custom = [...new Set(store.records().map((record) => record.category))];
      const known = new Set(EXPENSE_CATEGORIES.map((category) => category.value));
      return [
        ...EXPENSE_CATEGORIES,
        ...custom
          .filter((category) => !known.has(category))
          .map((category) => ({ value: category, label: category })),
      ];
    });

    const filtered = computed(() =>
      filterExpenses(store.records(), {
        period: 'all',
        status: store.statusFilter() === 'all' ? 'all' : 'active',
        type: store.type(),
        category: store.category(),
        paymentMethod: 'all',
        beneficiary: '',
        search: store.search(),
      }).filter((record) => {
        if (store.tab() === 'scheduled' && record.type === 'inmediato') return false;
        if (store.statusFilter() === 'all') return true;
        return record.status === store.statusFilter();
      }),
    );

    const pageCount = computed(() =>
      Math.max(1, Math.ceil(filtered().length / EXPENSES_PAGE_SIZE)),
    );
    const currentPage = computed(() => Math.min(Math.max(1, store.page()), pageCount()));

    return {
      greeting: computed(() => {
        const hour = new Date().getHours();
        const prefix = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
        const name = auth.user()?.name?.trim().split(/\s+/)[0];
        return name ? `${prefix}, ${name}` : prefix;
      }),
      categoryLabels: computed<Record<string, string>>(() =>
        Object.fromEntries(categories().map((category) => [category.value, category.label])),
      ),
      categories,
      filtered,
      pageCount,
      currentPage,
      pagedRecords: computed(() =>
        filtered().slice(
          (currentPage() - 1) * EXPENSES_PAGE_SIZE,
          currentPage() * EXPENSES_PAGE_SIZE,
        ),
      ),
      summary: computed(() => computeExpensesSummary(store.records())),
      hasRecords: computed(() => store.records().length > 0),
      filteredCount: computed(() => filtered().length),
    };
  }),
  withMethods(
    (
      store,
      repo = inject(EXPENSES_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async loadExpenses(): Promise<void> {
        try {
          const records = await firstValueFrom(repo.listExpenses());
          patchState(store, { records });
        } catch (error) {
          notificationService.showError(describeError(error, 'No se pudieron cargar los gastos.'));
        }
      },

      async addExpense(payload: CreateExpensePayload): Promise<ExpensesMutationResult> {
        const normalized = createExpenseRecord(payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa concepto, categoría, tipo e importe.' };
        }
        try {
          let record = await firstValueFrom(repo.createExpense(toPayload(normalized)));
          if (normalized.type === 'inmediato' && record.status === 'pendiente') {
            record = await firstValueFrom(repo.payExpense(record.id));
          }
          patchState(store, { records: [record, ...store.records()], page: 1 });
          notificationService.showSuccess('Gasto registrado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar el gasto.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async updateExpense(
        id: string,
        payload: CreateExpensePayload,
      ): Promise<ExpensesMutationResult> {
        const current = store.records().find((record) => record.id === id);
        if (!current) return { ok: false, message: 'El gasto no existe.' };
        const normalized = updateExpenseRecord(current, payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa concepto, categoría, tipo e importe.' };
        }
        try {
          const record = await firstValueFrom(repo.updateExpense(id, toPayload(normalized)));
          patchState(store, {
            records: store.records().map((item) => (item.id === id ? record : item)),
          });
          notificationService.showSuccess('Gasto actualizado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el gasto.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async markPaid(id: string): Promise<ExpensesMutationResult> {
        try {
          const record = await firstValueFrom(repo.payExpense(id));
          patchState(store, {
            records: store.records().map((item) => (item.id === id ? record : item)),
          });
          notificationService.showSuccess('Gasto marcado como pagado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo marcar el gasto como pagado.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async cancelExpense(id: string): Promise<ExpensesMutationResult> {
        try {
          const record = await firstValueFrom(repo.cancelExpense(id));
          patchState(store, {
            records: store.records().map((item) => (item.id === id ? record : item)),
          });
          notificationService.showSuccess('Gasto cancelado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo cancelar el gasto.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async removeExpense(id: string): Promise<ExpensesMutationResult> {
        try {
          await firstValueFrom(repo.removeExpense(id));
          patchState(store, {
            records: store.records().filter((record) => record.id !== id),
          });
          notificationService.showSuccess('Gasto eliminado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo eliminar el gasto.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      setTab(tab: 'all' | 'scheduled'): void {
        patchState(store, { tab, page: 1 });
      },

      setType(type: 'all' | ExpenseType): void {
        patchState(store, { type, page: 1 });
      },

      setStatus(status: 'all' | 'pendiente' | 'pagado'): void {
        patchState(store, { statusFilter: status, page: 1 });
      },

      setCategory(category: string): void {
        patchState(store, { category, page: 1 });
      },

      setSearch(search: string): void {
        patchState(store, { search, page: 1 });
      },

      nextPage(): void {
        if (store.currentPage() < store.pageCount()) {
          patchState(store, { page: store.currentPage() + 1 });
        }
      },

      previousPage(): void {
        if (store.currentPage() > 1) {
          patchState(store, { page: store.currentPage() - 1 });
        }
      },
    }),
  ),
  withHooks({
    onInit(store) {
      void store.loadExpenses();
    },
  }),
);
