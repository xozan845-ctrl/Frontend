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
import { PURCHASES_REPOSITORY } from '../../repositories/purchases.repository';
import {
  buildPurchaseHistoryRows,
  buildPurchaseOrderRows,
  buildSupplierRows,
  computePurchaseKpis,
  createDirectPurchaseRecord,
  createNewProductPurchaseRecord,
  createPurchaseOrder,
  createPurchaseRecord,
  filterPurchaseRecords,
  nextDocumentNumber,
  normalizePurchaseText,
} from '../../adapters/purchases/purchases.adapter';
import { sanitizePurchaseDocumentSettings } from '../../adapters/purchases/purchases-backend.adapter';
import {
  DEFAULT_PURCHASE_DOCUMENT_SETTINGS,
  PURCHASE_HISTORY_PAGE_SIZE,
  purchasePageCount,
} from '../../constants/purchases.constants';
import type {
  CreateDirectPurchaseInput,
  CreateNewProductPurchaseInput,
  CreateOrderInput,
  CreatePurchaseInput,
  CreateSupplierInput,
  PurchaseDocumentSettings,
  PurchaseMutationResult,
  PurchaseOrder,
  PurchasePeriod,
  PurchaseRecord,
  PurchaseStatusFilter,
} from '../../models/purchase.model';
import type { PurchasesState } from './purchases.state';

const initialState: PurchasesState = {
  records: [],
  orders: [],
  suppliers: [],
  suppliersLoading: false,
  suppliersError: null,
  savingSupplier: false,
  documentSettings: { ...DEFAULT_PURCHASE_DOCUMENT_SETTINGS },
  query: '',
  period: 'mes',
  customFrom: '',
  customTo: '',
  status: 'todas',
  page: 1,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/**
 * Compras de la empresa (ADR-66): historial, órdenes de compra, proveedores y
 * preferencias de documentos contra `/comercio/*`. Los derivados viven en
 * `withComputed` (`R-ST-3`) y la página solo orquesta el store (`R-AR-8`).
 */
export const PurchasesStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed((store) => {
    const filteredRecords = computed(() =>
      filterPurchaseRecords(store.records(), {
        period: store.period(),
        customFrom: store.customFrom(),
        customTo: store.customTo(),
        status: store.status(),
        query: store.query(),
      }),
    );
    const pageCount = computed(() => purchasePageCount(filteredRecords().length));
    const currentPage = computed(() => Math.min(Math.max(1, store.page()), pageCount()));

    return {
      filteredRecords,
      historyRows: computed(() => buildPurchaseHistoryRows(filteredRecords())),
      filteredCount: computed(() => filteredRecords().length),
      pageCount,
      currentPage,
      pagedRows: computed(() =>
        buildPurchaseHistoryRows(filteredRecords()).slice(
          (currentPage() - 1) * PURCHASE_HISTORY_PAGE_SIZE,
          currentPage() * PURCHASE_HISTORY_PAGE_SIZE,
        ),
      ),
      kpis: computed(() => computePurchaseKpis(store.records())),
      supplierRows: computed(() => buildSupplierRows(store.suppliers(), store.records())),
      orderRows: computed(() => buildPurchaseOrderRows(store.orders())),
      orderCount: computed(() => store.orders().length),
      nextPurchaseNumber: computed(() => nextDocumentNumber(store.records(), 'C')),
      nextOrderNumber: computed(() => nextDocumentNumber(store.orders(), 'OC')),
      hasRecords: computed(() => store.records().length > 0),
      hasFilteredRecords: computed(() => filteredRecords().length > 0),
      hasSuppliers: computed(() => store.suppliers().length > 0),
      hasOrders: computed(() => store.orders().length > 0),
      isCustomPeriod: computed(() => store.period() === 'personalizado'),
      isFirstPage: computed(() => currentPage() === 1),
      isLastPage: computed(() => currentPage() >= pageCount()),
    };
  }),
  withMethods(
    (
      store,
      repo = inject(PURCHASES_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const appendPurchase = async (
        operation: Promise<PurchaseRecord>,
        successMessage: string,
        fallbackError: string,
      ): Promise<PurchaseMutationResult> => {
        try {
          const record = await operation;
          patchState(store, { records: [record, ...store.records()], page: 1 });
          notificationService.showSuccess(successMessage);
          return { ok: true };
        } catch (error) {
          const message = describeError(error, fallbackError);
          notificationService.showError(message);
          return { ok: false, message };
        }
      };

      const appendOrder = async (
        operation: Promise<PurchaseOrder>,
        successMessage: string,
        fallbackError: string,
      ): Promise<PurchaseMutationResult> => {
        try {
          const order = await operation;
          patchState(store, { orders: [order, ...store.orders()] });
          notificationService.showSuccess(successMessage);
          return { ok: true };
        } catch (error) {
          const message = describeError(error, fallbackError);
          notificationService.showError(message);
          return { ok: false, message };
        }
      };

      const replaceOrder = (id: string, order: PurchaseOrder): PurchaseOrder[] =>
        store.orders().map((item) => (item.id === id ? order : item));

      return {
        async addPurchase(input: CreatePurchaseInput): Promise<PurchaseMutationResult> {
          const record = createPurchaseRecord(input, store.nextPurchaseNumber());
          if (!record) {
            return {
              ok: false,
              message: 'Revisa el proveedor, las líneas y el total de la compra.',
            };
          }
          return appendPurchase(
            firstValueFrom(repo.createPurchase(record)),
            `Compra ${record.number} registrada.`,
            'No se pudo registrar la compra.',
          );
        },

        async addDirectPurchase(input: CreateDirectPurchaseInput): Promise<PurchaseMutationResult> {
          const record = createDirectPurchaseRecord(input, store.nextPurchaseNumber());
          if (!record) {
            return { ok: false, message: 'Revisa el concepto, el monto y la fecha.' };
          }
          return appendPurchase(
            firstValueFrom(repo.createDirectPurchase(record)),
            'Compra directa registrada.',
            'No se pudo registrar la compra directa.',
          );
        },

        async addNewProductPurchase(
          input: CreateNewProductPurchaseInput,
        ): Promise<PurchaseMutationResult> {
          const record = createNewProductPurchaseRecord(input, store.nextPurchaseNumber());
          if (!record) {
            return {
              ok: false,
              message: 'Revisa el producto, el costo, el precio y la cantidad.',
            };
          }
          return appendPurchase(
            firstValueFrom(repo.createNewProductPurchase(record)),
            'Producto comprado y agregado al inventario.',
            'No se pudo registrar el producto comprado.',
          );
        },

        async addOrder(input: CreateOrderInput): Promise<PurchaseMutationResult> {
          const order = createPurchaseOrder(input, store.nextOrderNumber());
          if (!order) {
            return { ok: false, message: 'Agrega al menos un producto con costo a la orden.' };
          }
          return appendOrder(
            firstValueFrom(repo.createOrder(order)),
            `Orden ${order.number} creada.`,
            'No se pudo crear la orden.',
          );
        },

        async convertOrderToPurchase(id: string): Promise<PurchaseMutationResult> {
          const order = store.orders().find((item) => item.id === id);
          if (!order || order.status !== 'pendiente') {
            return { ok: false, message: 'La orden ya no está pendiente.' };
          }
          try {
            const updated = await firstValueFrom(repo.convertOrder(id));
            const records = await firstValueFrom(repo.listPurchases());
            patchState(store, {
              orders: replaceOrder(id, updated),
              records,
              page: 1,
            });
            notificationService.showSuccess(`Orden ${order.number} convertida en compra.`);
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo convertir la orden.');
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async cancelOrder(id: string): Promise<PurchaseMutationResult> {
          try {
            const updated = await firstValueFrom(repo.cancelOrder(id));
            patchState(store, { orders: replaceOrder(id, updated) });
            notificationService.showSuccess('Orden anulada.');
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo anular la orden.');
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async cancelPurchase(id: string): Promise<PurchaseMutationResult> {
          try {
            const updated = await firstValueFrom(repo.cancelPurchase(id));
            patchState(store, {
              records: store.records().map((record) => (record.id === id ? updated : record)),
            });
            notificationService.showSuccess('Compra anulada.');
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo anular la compra.');
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async removePurchase(id: string): Promise<PurchaseMutationResult> {
          try {
            await firstValueFrom(repo.removePurchase(id));
            patchState(store, {
              records: store.records().filter((record) => record.id !== id),
            });
            notificationService.showSuccess('Compra eliminada.');
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo eliminar la compra.');
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async loadPurchases(): Promise<void> {
          try {
            const records = await firstValueFrom(repo.listPurchases());
            patchState(store, { records });
          } catch (error) {
            notificationService.showError(
              describeError(error, 'No se pudieron cargar las compras.'),
            );
          }
        },

        async loadOrders(): Promise<void> {
          try {
            const orders = await firstValueFrom(repo.listOrders());
            patchState(store, { orders });
          } catch (error) {
            notificationService.showError(
              describeError(error, 'No se pudieron cargar las órdenes.'),
            );
          }
        },

        async loadSuppliers(): Promise<void> {
          patchState(store, { suppliersLoading: true, suppliersError: null });
          try {
            const suppliers = await firstValueFrom(repo.listSuppliers());
            patchState(store, { suppliers, suppliersLoading: false, suppliersError: null });
          } catch (error) {
            const message = describeError(error, 'No se pudieron cargar los proveedores.');
            patchState(store, { suppliersLoading: false, suppliersError: message });
            notificationService.showError(message);
          }
        },

        async addSupplier(input: CreateSupplierInput): Promise<PurchaseMutationResult> {
          if (!input.name.trim()) {
            return { ok: false, message: 'Indica el nombre del proveedor.' };
          }
          const exists = store
            .suppliers()
            .some((item) => normalizePurchaseText(item.name) === normalizePurchaseText(input.name));
          if (exists) {
            return { ok: false, message: 'Ya existe un proveedor con ese nombre.' };
          }
          patchState(store, { savingSupplier: true, suppliersError: null });
          try {
            const supplier = await firstValueFrom(repo.createSupplier(input));
            patchState(store, {
              suppliers: [supplier, ...store.suppliers()],
              savingSupplier: false,
              suppliersError: null,
            });
            notificationService.showSuccess(`Proveedor "${supplier.name}" registrado.`);
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo registrar el proveedor.');
            patchState(store, { savingSupplier: false, suppliersError: message });
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async removeSupplier(id: string): Promise<PurchaseMutationResult> {
          patchState(store, { savingSupplier: true, suppliersError: null });
          try {
            await firstValueFrom(repo.removeSupplier(id));
            patchState(store, {
              suppliers: store.suppliers().filter((supplier) => supplier.id !== id),
              savingSupplier: false,
              suppliersError: null,
            });
            notificationService.showSuccess('Proveedor eliminado.');
            return { ok: true };
          } catch (error) {
            const message = describeError(error, 'No se pudo eliminar el proveedor.');
            patchState(store, { savingSupplier: false, suppliersError: message });
            notificationService.showError(message);
            return { ok: false, message };
          }
        },

        async loadDocumentSettings(): Promise<void> {
          try {
            const documentSettings = await firstValueFrom(repo.getDocumentSettings());
            patchState(store, { documentSettings });
          } catch (error) {
            notificationService.showError(
              describeError(error, 'No se pudieron cargar las preferencias de documentos.'),
            );
          }
        },

        async updateDocumentSettings(settings: PurchaseDocumentSettings): Promise<void> {
          const sanitized = sanitizePurchaseDocumentSettings(settings);
          try {
            const saved = await firstValueFrom(repo.saveDocumentSettings(sanitized));
            patchState(store, { documentSettings: saved });
            notificationService.showSuccess('Preferencias de documentos guardadas.');
          } catch (error) {
            notificationService.showError(
              describeError(error, 'No se pudieron guardar las preferencias de documentos.'),
            );
          }
        },

        setQuery(query: string): void {
          patchState(store, { query, page: 1 });
        },

        setPeriod(period: PurchasePeriod): void {
          patchState(store, { period, page: 1 });
        },

        setCustomFrom(customFrom: string): void {
          patchState(store, { customFrom, period: 'personalizado', page: 1 });
        },

        setCustomTo(customTo: string): void {
          patchState(store, { customTo, period: 'personalizado', page: 1 });
        },

        setStatus(status: PurchaseStatusFilter): void {
          patchState(store, { status, page: 1 });
        },

        setPage(page: number): void {
          patchState(store, { page: Math.max(1, Math.trunc(page)) });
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

        clearFilters(): void {
          patchState(store, { query: '', period: 'mes', status: 'todas', page: 1 });
        },

        reset(): void {
          patchState(store, { ...initialState });
        },
      };
    },
  ),
  withHooks({
    onInit(store) {
      void store.loadSuppliers();
      void store.loadPurchases();
      void store.loadOrders();
      void store.loadDocumentSettings();
    },
  }),
);
