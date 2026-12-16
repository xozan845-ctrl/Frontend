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
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { withOrders } from '@shared/orders/state/with-orders/with-orders.state';
import type { OrderResponse } from '../../../orders/public-api';
import { CATALOG_PRODUCT_REPOSITORY } from '../../../catalog/public-api';
import {
  buildCompanySaleRows,
  buildRecurringClients,
  computeCompanySaleKpis,
  filterCompanySaleRows,
  nextCompanySaleNumber,
} from '../../adapters/company-sale/company-sale.adapter';
import { buildClients } from '../../../clients/public-api';
import { CLIENTS_REPOSITORY } from '../../../clients/public-api';
import {
  COMPANY_SALE_DEFAULT_PROVIDER,
  COMPANY_SALE_PAGE_SIZE,
} from '../../constants/company-sales.constants';
import type {
  CompanySaleMutationResult,
  CompanySalePaymentFilter,
  CompanySalePeriod,
  CreateCompanyOrderPayload,
  CreateCompanySalePayload,
} from '../../models/company-sale.model';
import {
  COMPANY_ORDERS_SOURCE,
  COMPANY_PORTAL_REPOSITORY,
} from '../../repositories/company-portal.repository';
import type { CompanySalesState } from './company-sales.state';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string | undefined | null): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

const initialState: CompanySalesState = {
  products: [],
  stores: [],
  salesAccount: null,
  localSales: [],
  localClients: [],
  productsLoading: false,
  period: 'month',
  payment: 'all',
  search: '',
  customFrom: '',
  customTo: '',
  page: 1,
  lastCreated: null,
};

/**
 * Ventas del workspace de empresa (ADR-53). Las órdenes vienen de
 * `/orders/empresa` y la venta directa se registra con `POST /orders/empresa`.
 * Los derivados (KPIs, filtros, recurrentes y paginación) viven en
 * `withComputed`; la página solo consume señales.
 */
export const CompanySalesStore = signalStore(
  withContextIsolation(),
  withOrders<OrderResponse>(COMPANY_ORDERS_SOURCE, {
    loadErrorMessage: 'No se pudieron cargar las ventas.',
  }),
  withState(initialState),
  withComputed((store) => {
    const clients = computed(() => buildClients(store.orderRecords(), store.localClients()));

    const rows = computed(() =>
      buildCompanySaleRows({
        orders: store.orderRecords(),
        clients: clients(),
        stores: store.stores(),
        salesAccount: store.salesAccount(),
        localSales: store.localSales(),
      }),
    );

    const filteredRows = computed(() =>
      filterCompanySaleRows(rows(), {
        period: store.period(),
        payment: store.payment(),
        search: store.search(),
        customFrom: store.customFrom(),
        customTo: store.customTo(),
      }),
    );

    const filteredCount = computed(() => filteredRows().length);
    const pageCount = computed(() =>
      Math.max(1, Math.ceil(filteredCount() / COMPANY_SALE_PAGE_SIZE)),
    );
    const currentPage = computed(() => Math.min(Math.max(1, store.page()), pageCount()));

    return {
      /** Órdenes de empresa normalizadas que consume la pantalla. */
      orders: computed(() => store.orderRecords()),
      clients,
      rows,
      filteredRows,
      filteredCount,
      pageCount,
      currentPage,
      pagedRows: computed(() =>
        filteredRows().slice(
          (currentPage() - 1) * COMPANY_SALE_PAGE_SIZE,
          currentPage() * COMPANY_SALE_PAGE_SIZE,
        ),
      ),
      kpis: computed(() => computeCompanySaleKpis(rows())),
      recurringClients: computed(() => buildRecurringClients(clients())),
      nextNumber: computed(() => nextCompanySaleNumber(store.localSales())),
      providerName: computed(() => store.stores()[0]?.name ?? COMPANY_SALE_DEFAULT_PROVIDER),
      hasRows: computed(() => rows().length > 0),
      hasFilteredRows: computed(() => filteredCount() > 0),
      hasFilters: computed(
        () =>
          store.period() !== 'month' ||
          store.payment() !== 'all' ||
          store.search().trim().length > 0,
      ),
      isFirstPage: computed(() => currentPage() === 1),
      isLastPage: computed(() => currentPage() >= pageCount()),
      hasProducts: computed(() => store.products().length > 0),
      activeProducts: computed(() =>
        store.products().filter((product) => product.status === 'disponible'),
      ),
    };
  }),
  withMethods(
    (
      store,
      portalRepo = inject(COMPANY_PORTAL_REPOSITORY),
      catalogRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      clientsRepo = inject(CLIENTS_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      loadClients: rxMethod<void>(
        pipe(
          switchMap(() =>
            clientsRepo.listClients().pipe(
              tap((localClients) => patchState(store, { localClients })),
              catchError(() => EMPTY),
            ),
          ),
        ),
      ),

      loadProducts: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { productsLoading: true, error: null })),
          switchMap(() =>
            catalogRepo.list({ limit: 100, status: 'disponible' }).pipe(
              map((page) => page.items),
              tap((products) =>
                patchState(store, { products, productsLoading: false, error: null }),
              ),
              catchError((error: Error) => {
                const message = error.message || 'No se pudo cargar el catálogo.';
                patchState(store, { productsLoading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      loadStores: rxMethod<void>(
        pipe(
          switchMap(() =>
            portalRepo.stores().pipe(
              tap((stores) => patchState(store, { stores })),
              catchError(() => EMPTY),
            ),
          ),
        ),
      ),

      loadSales: rxMethod<void>(
        pipe(
          switchMap(() =>
            portalRepo.sales().pipe(
              tap((salesAccount) => patchState(store, { salesAccount })),
              catchError(() => EMPTY),
            ),
          ),
        ),
      ),

      async createSale(payload: CreateCompanySalePayload): Promise<CompanySaleMutationResult> {
        const items = payload.lines
          .filter((line) => !!line.referenceId?.trim())
          .map((line) => ({ itemId: line.referenceId as string, quantity: line.quantity }));
        if (items.length === 0 || items.length !== payload.lines.length) {
          return {
            ok: false,
            message: 'La venta requiere productos o servicios con oferta activa.',
          };
        }
        let clientPartId = isUuid(payload.client.clientId)
          ? (payload.client.clientId as string)
          : null;
        if (payload.client.mode === 'quick') {
          const name = payload.client.name.trim();
          if (!name) {
            return { ok: false, message: 'Escribe el nombre del cliente.' };
          }
          try {
            const record = await firstValueFrom(
              clientsRepo.createClient({
                name,
                phone: payload.client.phone?.trim() ?? '',
                email: payload.client.email?.trim().toLowerCase() ?? '',
                company: payload.client.company?.trim() ?? '',
              }),
            );
            clientPartId = isUuid(record.buyerId)
              ? (record.buyerId as string)
              : isUuid(record.id)
                ? record.id
                : null;
            patchState(store, { localClients: [...store.localClients(), record] });
          } catch (error) {
            const message = (error as Error)?.message || 'No se pudo registrar el cliente.';
            notificationService.showError(message);
            return { ok: false, message };
          }
        }
        const order: CreateCompanyOrderPayload = {
          items,
          clientPartId,
          paymentMethod: payload.paymentMethod,
          discountPercent: payload.discountPercent,
          notes: payload.notes.trim(),
          date: payload.date,
        };
        try {
          await firstValueFrom(portalRepo.createSale(order));
          store.refresh();
          notificationService.showSuccess('Venta registrada.');
          return { ok: true };
        } catch (error) {
          const message = (error as Error)?.message || 'No se pudo registrar la venta.';
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      setPeriod(period: CompanySalePeriod): void {
        patchState(store, { period, page: 1 });
      },

      setPayment(payment: CompanySalePaymentFilter): void {
        patchState(store, { payment, page: 1 });
      },

      setSearch(search: string): void {
        patchState(store, { search, page: 1 });
      },

      setCustomFrom(customFrom: string): void {
        patchState(store, { customFrom, page: 1 });
      },

      setCustomTo(customTo: string): void {
        patchState(store, { customTo, page: 1 });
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
        patchState(store, {
          period: 'month',
          payment: 'all',
          search: '',
          customFrom: '',
          customTo: '',
          page: 1,
        });
      },

      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
  withHooks({
    onInit(store) {
      void store.loadClients();
    },
  }),
);
