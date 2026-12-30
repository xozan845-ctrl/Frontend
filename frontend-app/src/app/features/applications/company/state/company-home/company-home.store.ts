import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { Observable, forkJoin, of, pipe } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import {
  buildBusinessBars,
  buildBusinessDonut,
  buildCollectionGauge,
  buildEvolutionChart,
  buildExpenseBars,
  buildHomeAlerts,
  buildHomeKpis,
  buildRetentionBars,
  buildSalesChart,
  buildSalesForecast,
  buildStatusBars,
} from '../../adapters/company-home/company-home.adapter';
import { HOME_PERIOD_OPTIONS } from '../../constants/company-home.constants';
import {
  COMPANY_HOME_REPOSITORY,
  type CompanyHomeRepository,
} from '../../repositories/company-home.repository';
import type {
  HomeCommercialData,
  HomeFinanceData,
  HomeInventoryData,
  HomeLogisticsData,
  HomeOrdersData,
  HomePeriod,
  HomeSection,
  HomeSectionOutcome,
  HomeTeamData,
} from '../../models/company-home.model';
import { initialCompanyHomeState } from './company-home.state';

function outcome<T>(source: Observable<T>, fallback: string): Observable<HomeSectionOutcome<T>> {
  return source.pipe(
    map((data): HomeSectionOutcome<T> => ({ ok: true, data })),
    catchError((error: unknown) => {
      const message = (error as Error)?.message || fallback;
      return of<HomeSectionOutcome<T>>({ ok: false, error: message });
    }),
  );
}

function toSection<T>(result: HomeSectionOutcome<T>): HomeSection<T> {
  return result.ok
    ? { status: 'ready', data: result.data, error: null }
    : { status: 'error', data: null, error: result.error };
}

/** Resumen global del Inicio de empresa con degradación parcial por sección. */
export const CompanyHomeStore = signalStore(
  withState(initialCompanyHomeState),
  withComputed((store) => ({
    commercialData: computed(() => store.commercial().data),
    ordersData: computed(() => store.orders().data),
    financeData: computed(() => store.finance().data),
    inventoryData: computed(() => store.inventory().data),
    logisticsData: computed(() => store.logistics().data),
    teamData: computed(() => store.team().data),
    loading: computed(
      () =>
        store.commercial().status === 'loading' ||
        store.orders().status === 'loading' ||
        store.finance().status === 'loading' ||
        store.inventory().status === 'loading' ||
        store.logistics().status === 'loading' ||
        store.team().status === 'loading',
    ),
    periodLabel: computed(
      () => HOME_PERIOD_OPTIONS.find((period) => period.value === store.period())?.label ?? 'Mes',
    ),
    hasAnyData: computed(
      () =>
        !!store.commercial().data ||
        !!store.orders().data ||
        !!store.finance().data ||
        !!store.inventory().data ||
        !!store.logistics().data ||
        !!store.team().data,
    ),
    kpis: computed(() =>
      buildHomeKpis({
        commercial: store.commercial().data,
        orders: store.orders().data,
        finance: store.finance().data,
      }),
    ),
    salesChart: computed(() =>
      store.orders().data ? buildSalesChart(store.orders().data!.daily, store.period()) : [],
    ),
    salesForecast: computed(() =>
      store.orders().data ? buildSalesForecast(store.orders().data!.daily, store.period()) : [],
    ),
    evolutionChart: computed(() => buildEvolutionChart(store.commercial().data?.evolution ?? [])),
    businessDonut: computed(() => buildBusinessDonut(store.commercial().data?.businesses ?? [])),
    collectionGauge: computed(() => buildCollectionGauge(store.orders().data)),
    businessBars: computed(() => buildBusinessBars(store.commercial().data?.businesses ?? [])),
    expenseBars: computed(() => buildExpenseBars(store.finance().data?.expensesByCategory ?? [])),
    retentionBars: computed(() => buildRetentionBars(store.commercial().data?.cohorts ?? [])),
    statusBars: computed(() => buildStatusBars(store.orders().data?.byStatus ?? [])),
    alerts: computed(() =>
      buildHomeAlerts({
        orders: store.orders().data,
        finance: store.finance().data,
        inventory: store.inventory().data,
        logistics: store.logistics().data,
        team: store.team().data,
      }),
    ),
  })),
  withMethods((store, repo: CompanyHomeRepository = inject(COMPANY_HOME_REPOSITORY)) => {
    const load = rxMethod<void>(
      pipe(
        tap(() =>
          patchState(store, {
            refreshing: true,
            commercial: { ...store.commercial(), status: 'loading', error: null },
            orders: { ...store.orders(), status: 'loading', error: null },
            finance: { ...store.finance(), status: 'loading', error: null },
            inventory: { ...store.inventory(), status: 'loading', error: null },
            logistics: { ...store.logistics(), status: 'loading', error: null },
            team: { ...store.team(), status: 'loading', error: null },
          }),
        ),
        switchMap(() => {
          const period = store.period();
          return forkJoin({
            commercial: outcome<HomeCommercialData>(
              repo.getCommercial(period),
              'No se pudo cargar el resumen comercial.',
            ),
            orders: outcome<HomeOrdersData>(
              repo.getOrders(period),
              'No se pudo cargar el resumen de pedidos.',
            ),
            finance: outcome<HomeFinanceData>(
              repo.getFinance(),
              'No se pudo cargar el resumen financiero.',
            ),
            inventory: outcome<HomeInventoryData>(
              repo.getInventory(),
              'No se pudo cargar el inventario.',
            ),
            logistics: outcome<HomeLogisticsData>(
              repo.getLogistics(),
              'No se pudo cargar la logística.',
            ),
            team: outcome<HomeTeamData>(repo.getTeam(), 'No se pudo cargar el resumen del equipo.'),
          }).pipe(
            tap((results) =>
              patchState(store, {
                refreshing: false,
                commercial: toSection(results.commercial),
                orders: toSection(results.orders),
                finance: toSection(results.finance),
                inventory: toSection(results.inventory),
                logistics: toSection(results.logistics),
                team: toSection(results.team),
              }),
            ),
          );
        }),
      ),
    );

    return {
      load,
      refresh(): void {
        load();
      },
      setPeriod(period: HomePeriod): void {
        if (period === store.period()) return;
        patchState(store, { period });
        load();
      },
      reset(): void {
        patchState(store, initialCompanyHomeState);
      },
    };
  }),
);
