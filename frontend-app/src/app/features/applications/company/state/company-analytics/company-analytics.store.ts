import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { COMPANY_ANALYTICS_REPOSITORY } from '../../repositories/company-analytics.repository';
import type { CompanyAnalyticsState } from './company-analytics.state';

const initialState: CompanyAnalyticsState = {
  analytics: {
    totals: { orders: 0, uniqueClients: 0, sales: 0, commissions: 0, margin: 0, averageTicket: 0 },
    businesses: [],
    evolution: [],
  },
  retention: { firstMonth: 0, cohorts: 0 },
  settlements: [],
  reports: [],
  loading: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Analítica, liquidaciones y reportes por negocio (ADR-23/6). */
export const CompanyAnalyticsStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    totals: computed(() => store.analytics().totals),
    settlementsTotal: computed(
      () => Math.round(store.settlements().reduce((sum, item) => sum + item.amount, 0) * 100) / 100,
    ),
    pendingSettlements: computed(
      () => store.settlements().filter((item) => item.status !== 'pagada').length,
    ),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_ANALYTICS_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        const results = await Promise.allSettled([
          firstValueFrom(repo.getBusinessAnalytics()),
          firstValueFrom(repo.getRetention()),
          firstValueFrom(repo.listSettlements()),
          firstValueFrom(repo.listBusinessReports()),
        ]);
        const [analyticsResult, retentionResult, settlementsResult, reportsResult] = results;
        const failed = results.find((result) => result.status === 'rejected');
        const message = failed
          ? describeError(
              failed.status === 'rejected' ? failed.reason : undefined,
              'No se pudo cargar la analítica.',
            )
          : null;
        patchState(store, {
          ...(analyticsResult.status === 'fulfilled' ? { analytics: analyticsResult.value } : {}),
          ...(retentionResult.status === 'fulfilled' ? { retention: retentionResult.value } : {}),
          ...(settlementsResult.status === 'fulfilled'
            ? { settlements: settlementsResult.value }
            : {}),
          ...(reportsResult.status === 'fulfilled' ? { reports: reportsResult.value } : {}),
          loading: false,
          error: message,
        });
        if (message) notificationService.showError(message);
      },
    }),
  ),
);
