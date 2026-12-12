import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { AuthStore } from '../../../auth/public-api';
import type { Business } from '../../models/business.model';
import { BusinessContextService } from '../../services/business-context/business-context.service';
import type { BusinessContextState } from './business-context.state';

const initialState: BusinessContextState = {
  businesses: [],
  loading: false,
  error: null,
};

/**
 * Contexto de negocio del workspace empresarial. Mantiene la lista, el negocio
 * activo y la sesión actualizada; la página solo consume señales (R-ST-3).
 */
export const BusinessContextStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ businesses }) => {
    const auth = inject(AuthStore);
    return {
      options: computed(() =>
        businesses().map((business) => ({ id: business.id, label: business.name })),
      ),
      activeBusinessId: computed(() => auth.user()?.negocioId ?? ''),
      defaultBusiness: computed(
        () => businesses().find((business) => business.isDefault) ?? businesses()[0] ?? null,
      ),
    };
  }),
  withMethods((store, service = inject(BusinessContextService), auth = inject(AuthStore)) => ({
    load(): Observable<Business[]> {
      if (store.businesses().length > 0) return of(store.businesses());
      patchState(store, { loading: true, error: null });
      return service.list().pipe(
        tap((businesses) => patchState(store, { businesses, loading: false, error: null })),
        catchError((error: Error) => {
          patchState(store, {
            loading: false,
            error: error.message || 'No se pudieron cargar los negocios.',
          });
          return of([]);
        }),
      );
    },
    switchBusiness(businessId: string): Observable<boolean> {
      const refreshToken = auth.refreshToken();
      if (!refreshToken) return of(false);
      return service.switch(businessId, refreshToken).pipe(
        tap((response) => {
          auth.setSession(response);
          patchState(store, { error: null });
        }),
        map(() => true),
        catchError((error: Error) => {
          patchState(store, {
            error: error.message || 'No se pudo cambiar de negocio.',
          });
          return of(false);
        }),
      );
    },
    reset(): void {
      patchState(store, initialState);
    },
  })),
);
