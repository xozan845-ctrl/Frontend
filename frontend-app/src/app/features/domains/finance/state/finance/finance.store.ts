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
import { CASH_PAGE_SIZE } from '../../constants/finance.constants';
import {
  buildCashLedgerDesc,
  cashBalance,
  cashToday,
  computeCashKpis,
  createCashMovementRecord,
  filterCashLedger,
  mergeCashMovements,
} from '../../adapters/cash/cash-movements.adapter';
import {
  buildCashClosurePreview,
  computeCashTransferSummary,
  computePettyCashSummary,
  createCashClosure,
  createCashPaymentMethod,
  createCashTransfer,
  createPettyCashMovement,
  createPettyCashFund,
  emptyPettyCashFund,
  summarizeCashPaymentMethods,
} from '../../adapters/cash/cash-sections.adapter';
import { FINANCE_REPOSITORY } from '../../repositories/finance.repository';
import type {
  CashMovement,
  CashPeriod,
  CreateCashClosurePayload,
  CreateCashMovementPayload,
  CreateCashPaymentMethodPayload,
  CreateCashTransferPayload,
  CreatePettyCashMovementPayload,
  FinanceMutationResult,
} from '../../models/finance.model';
import type { FinanceState } from './finance.state';

const initialState: FinanceState = {
  cash: [],
  externalCash: [],
  methods: [],
  closures: [],
  pettyFund: emptyPettyCashFund(),
  pettyMovements: [],
  transfers: [],
  filters: { period: 'mes', search: '', page: 1 },
};

function toMovementPayload(movement: CashMovement): CreateCashMovementPayload {
  return {
    date: movement.date,
    type: movement.type,
    concept: movement.concept,
    amount: movement.amount,
    paymentMethod: movement.paymentMethod,
    category: movement.category,
    currency: movement.currency,
    originalAmount: movement.originalAmount,
    exchangeRate: movement.exchangeRate,
    reference: movement.reference,
    observations: movement.observations,
    source: movement.source,
  };
}

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/**
 * Estado financiero de la empresa. El libro de caja combina los movimientos
 * persistidos en `/comercio/caja/*` con las ventas cobradas que la página
 * inyecta desde `CompanySalesStore` (`setExternalCash`). Los derivados (saldo
 * corrido, KPIs, filtros, cierres y resúmenes) viven en `withComputed`.
 */
export const FinanceStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => {
    const movements = computed(() => mergeCashMovements(store.cash(), store.externalCash()));
    const ledger = computed(() => buildCashLedgerDesc(movements()));
    const filteredLedger = computed(() =>
      filterCashLedger(ledger(), {
        ...store.filters(),
        flow: 'todos',
        origin: 'todos',
        status: 'completados',
        paymentMethod: 'todas',
        category: 'todas',
        customFrom: '',
        customTo: '',
      }),
    );
    const pageCount = computed(() =>
      Math.max(1, Math.ceil(filteredLedger().length / CASH_PAGE_SIZE)),
    );
    const currentPage = computed(() => Math.min(Math.max(1, store.filters().page), pageCount()));
    const pettySummary = computed(() =>
      computePettyCashSummary(store.pettyFund(), store.pettyMovements()),
    );
    const closurePreview = computed(() => {
      const preview = buildCashClosurePreview(movements(), cashToday());
      const existing = store.closures().find((closure) => closure.date === preview.date) ?? null;
      return { ...preview, existing };
    });

    return {
      movements,
      ledger,
      filteredLedger,
      pageCount,
      currentPage,
      pagedLedger: computed(() =>
        filteredLedger().slice(
          (currentPage() - 1) * CASH_PAGE_SIZE,
          currentPage() * CASH_PAGE_SIZE,
        ),
      ),
      filteredCount: computed(() => filteredLedger().length),
      cashKpis: computed(() => computeCashKpis(movements())),
      cashBalance: computed(() => cashBalance(movements())),
      methodSummaries: computed(() => summarizeCashPaymentMethods(store.methods(), movements())),
      activeMethods: computed(() => store.methods().filter((method) => method.active)),
      pettySummary,
      closurePreview,
      closureHistory: computed(() =>
        store
          .closures()
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date)),
      ),
      transferSummary: computed(() => computeCashTransferSummary(store.transfers())),
      transferHistory: computed(() =>
        store
          .transfers()
          .slice()
          .sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)),
      ),
      hasCash: computed(() => movements().length > 0),
      hasFilteredCash: computed(() => filteredLedger().length > 0),
      hasClosures: computed(() => store.closures().length > 0),
      isFirstPage: computed(() => currentPage() === 1),
      isLastPage: computed(() => currentPage() >= pageCount()),
      hasMethods: computed(() => store.methods().length > 0),
    };
  }),
  withMethods(
    (
      store,
      repo = inject(FINANCE_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async loadCash(): Promise<void> {
        try {
          const cash = await firstValueFrom(repo.listCashMovements());
          patchState(store, { cash });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar los movimientos de caja.'),
          );
        }
      },

      async loadMethods(): Promise<void> {
        try {
          const methods = await firstValueFrom(repo.listPaymentMethods());
          patchState(store, { methods });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar los métodos de pago.'),
          );
        }
      },

      async loadClosures(): Promise<void> {
        try {
          const closures = await firstValueFrom(repo.listClosures());
          patchState(store, { closures });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar los cierres de caja.'),
          );
        }
      },

      async loadPettyFund(): Promise<void> {
        try {
          const pettyFund = await firstValueFrom(repo.getPettyFund());
          patchState(store, { pettyFund });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudo cargar el fondo de caja chica.'),
          );
        }
      },

      async loadPettyMovements(): Promise<void> {
        try {
          const pettyMovements = await firstValueFrom(repo.listPettyMovements());
          patchState(store, { pettyMovements });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar los movimientos de caja chica.'),
          );
        }
      },

      async loadTransfers(): Promise<void> {
        try {
          const transfers = await firstValueFrom(repo.listTransfers());
          patchState(store, { transfers });
        } catch (error) {
          notificationService.showError(
            describeError(error, 'No se pudieron cargar las transferencias.'),
          );
        }
      },

      async addCashMovement(payload: CreateCashMovementPayload): Promise<FinanceMutationResult> {
        const normalized = createCashMovementRecord(payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa fecha, concepto e importe del movimiento.' };
        }
        try {
          const movement = await firstValueFrom(
            repo.createCashMovement(toMovementPayload(normalized)),
          );
          patchState(store, {
            cash: [movement, ...store.cash()],
            filters: { ...store.filters(), page: 1 },
          });
          notificationService.showSuccess('Movimiento de caja registrado.');
          return { ok: true, cashMovement: movement };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar el movimiento de caja.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async annulCashMovement(id: string): Promise<FinanceMutationResult> {
        const movement = store.cash().find((item) => item.id === id);
        if (!movement) {
          return { ok: false, message: 'Solo los movimientos manuales se pueden anular.' };
        }
        if (movement.status === 'anulado') {
          return { ok: false, message: 'El movimiento ya está anulado.' };
        }
        try {
          const updated = await firstValueFrom(repo.annulCashMovement(id));
          patchState(store, {
            cash: store.cash().map((item) => (item.id === id ? updated : item)),
          });
          notificationService.showInfo('Movimiento anulado.');
          return { ok: true, cashMovement: updated };
        } catch (error) {
          const message = describeError(error, 'No se pudo anular el movimiento.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async removeCashMovement(id: string): Promise<FinanceMutationResult> {
        try {
          await firstValueFrom(repo.removeCashMovement(id));
          patchState(store, { cash: store.cash().filter((item) => item.id !== id) });
          notificationService.showSuccess('Movimiento eliminado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo eliminar el movimiento.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      setExternalCash(movements: readonly CashMovement[]): void {
        patchState(store, { externalCash: movements.slice() });
      },

      setCashPeriod(period: CashPeriod): void {
        patchState(store, { filters: { ...store.filters(), period, page: 1 } });
      },

      setCashSearch(search: string): void {
        patchState(store, { filters: { ...store.filters(), search, page: 1 } });
      },

      setCashPage(page: number): void {
        patchState(store, { filters: { ...store.filters(), page: Math.max(1, page) } });
      },

      nextCashPage(): void {
        if (store.currentPage() < store.pageCount()) {
          patchState(store, { filters: { ...store.filters(), page: store.currentPage() + 1 } });
        }
      },

      previousCashPage(): void {
        if (store.currentPage() > 1) {
          patchState(store, { filters: { ...store.filters(), page: store.currentPage() - 1 } });
        }
      },

      resetCashFilters(): void {
        patchState(store, { filters: { period: 'mes', search: '', page: 1 } });
      },

      async addPaymentMethod(
        payload: CreateCashPaymentMethodPayload,
      ): Promise<FinanceMutationResult> {
        const normalized = createCashPaymentMethod(payload);
        if (!normalized) {
          return { ok: false, message: 'Indica el nombre del método de pago.' };
        }
        try {
          const method = await firstValueFrom(
            repo.createPaymentMethod({
              name: normalized.name,
              kind: normalized.kind,
              icon: normalized.icon,
            }),
          );
          patchState(store, { methods: [...store.methods(), method] });
          notificationService.showSuccess('Método de pago agregado.');
          return { ok: true, method };
        } catch (error) {
          const message = describeError(error, 'No se pudo agregar el método de pago.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async togglePaymentMethod(id: string): Promise<FinanceMutationResult> {
        const method = store.methods().find((item) => item.id === id);
        if (!method) return { ok: false, message: 'El método de pago no existe.' };
        try {
          const updated = await firstValueFrom(
            repo.updatePaymentMethod(id, { active: !method.active }),
          );
          patchState(store, {
            methods: store.methods().map((item) => (item.id === id ? updated : item)),
          });
          return { ok: true, method: updated };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el método de pago.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async removePaymentMethod(id: string): Promise<FinanceMutationResult> {
        if (store.methods().length <= 1) {
          return { ok: false, message: 'Debe existir al menos un método de pago.' };
        }
        const used = store.movements().some((movement) => movement.paymentMethod === id);
        if (used) {
          return {
            ok: false,
            message: 'El método tiene movimientos asociados. Desactívalo en lugar de eliminarlo.',
          };
        }
        try {
          await firstValueFrom(repo.removePaymentMethod(id));
          patchState(store, { methods: store.methods().filter((method) => method.id !== id) });
          notificationService.showSuccess('Método de pago eliminado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo eliminar el método de pago.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async addCashClosure(payload: CreateCashClosurePayload): Promise<FinanceMutationResult> {
        const preview = store.closurePreview();
        if (preview.existing) {
          return { ok: false, message: 'Ya existe un cierre para esa fecha.' };
        }
        if (payload.date !== preview.date) {
          return { ok: false, message: 'Solo puedes cerrar la caja del día de hoy.' };
        }
        const normalized = createCashClosure(preview, payload);
        if (!normalized) {
          return { ok: false, message: 'Indica el monto contado en caja.' };
        }
        try {
          const closure = await firstValueFrom(
            repo.createClosure({
              date: payload.date,
              countedBalance: normalized.countedBalance,
              notes: normalized.notes,
            }),
          );
          patchState(store, { closures: [closure, ...store.closures()] });
          notificationService.showSuccess('Cierre diario registrado.');
          return { ok: true, closure };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar el cierre de caja.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async updatePettyFund(amount: number, responsible: string): Promise<FinanceMutationResult> {
        const normalized = createPettyCashFund(amount, responsible);
        if (!normalized) {
          return { ok: false, message: 'El fondo de caja chica no puede ser negativo.' };
        }
        try {
          const pettyFund = await firstValueFrom(
            repo.savePettyFund(normalized.amount, normalized.responsible),
          );
          patchState(store, { pettyFund });
          notificationService.showSuccess('Fondo de caja chica actualizado.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el fondo de caja chica.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async addPettyCashMovement(
        payload: CreatePettyCashMovementPayload,
      ): Promise<FinanceMutationResult> {
        const normalized = createPettyCashMovement(payload);
        if (!normalized) {
          return { ok: false, message: 'Revisa el concepto y el monto.' };
        }
        try {
          const pettyMovement = await firstValueFrom(
            repo.createPettyMovement({
              date: normalized.date,
              type: normalized.type,
              concept: normalized.concept,
              amount: normalized.amount,
            }),
          );
          patchState(store, { pettyMovements: [pettyMovement, ...store.pettyMovements()] });
          notificationService.showSuccess(
            pettyMovement.type === 'gasto'
              ? 'Gasto de caja chica registrado.'
              : 'Reposición registrada.',
          );
          return { ok: true, pettyMovement };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar el movimiento de caja chica.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async addCashTransfer(payload: CreateCashTransferPayload): Promise<FinanceMutationResult> {
        const normalized = createCashTransfer(payload);
        if (!normalized) {
          return {
            ok: false,
            message: 'Revisa las cuentas, la fecha y el monto de la transferencia.',
          };
        }
        try {
          const transfer = await firstValueFrom(
            repo.createTransfer({
              date: normalized.date,
              fromId: normalized.fromId,
              fromLabel: normalized.fromLabel,
              fromKind: normalized.fromKind,
              toId: normalized.toId,
              toLabel: normalized.toLabel,
              toKind: normalized.toKind,
              amount: normalized.amount,
              concept: normalized.concept,
              notes: normalized.notes,
            }),
          );
          const [cash, transfers] = await Promise.all([
            firstValueFrom(repo.listCashMovements()),
            firstValueFrom(repo.listTransfers()),
          ]);
          patchState(store, { cash, transfers });
          notificationService.showSuccess('Transferencia registrada.');
          return { ok: true, transfer };
        } catch (error) {
          const message = describeError(error, 'No se pudo registrar la transferencia.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async annulCashTransfer(id: string): Promise<FinanceMutationResult> {
        const transfer = store.transfers().find((item) => item.id === id);
        if (!transfer) return { ok: false, message: 'La transferencia no existe.' };
        if (transfer.status === 'anulado') {
          return { ok: false, message: 'La transferencia ya está anulada.' };
        }
        try {
          const updated = await firstValueFrom(repo.annulTransfer(id));
          const [cash, transfers] = await Promise.all([
            firstValueFrom(repo.listCashMovements()),
            firstValueFrom(repo.listTransfers()),
          ]);
          patchState(store, {
            cash,
            transfers: transfers.map((item) => (item.id === id ? updated : item)),
          });
          notificationService.showInfo('Transferencia anulada.');
          return { ok: true, transfer: updated };
        } catch (error) {
          const message = describeError(error, 'No se pudo anular la transferencia.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      reset(): void {
        patchState(store, { filters: { period: 'mes', search: '', page: 1 } });
      },
    }),
  ),
  withHooks({
    onInit(store) {
      void store.loadCash();
      void store.loadMethods();
      void store.loadClosures();
      void store.loadPettyFund();
      void store.loadPettyMovements();
      void store.loadTransfers();
    },
  }),
);
