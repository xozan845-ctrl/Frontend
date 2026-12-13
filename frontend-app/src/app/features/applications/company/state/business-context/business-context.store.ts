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

/** Un negocio archivado o inactivo no se ofrece en el selector de contexto. */
function isSelectable(business: Business): boolean {
  return !business.status || business.status === 'activo';
}

/**
 * Contexto de negocio del workspace empresarial. Mantiene la lista y el
 * negocio activo; la administración (alta, estados, catálogo) vive en el store
 * lazy de la página de negocios para no cargar código en el bundle inicial.
 */
export const BusinessContextStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ businesses }) => {
    const auth = inject(AuthStore);
    return {
      options: computed(() =>
        businesses()
          .filter(isSelectable)
          .map((business) => ({ id: business.id, label: business.name })),
      ),
      activeBusinessId: computed(() => auth.user()?.negocioId ?? ''),
      defaultBusiness: computed(
        () =>
          businesses().find((business) => business.isDefault && isSelectable(business)) ??
          businesses().find(isSelectable) ??
          null,
      ),
    };
  }),
  withMethods((store, service = inject(BusinessContextService), auth = inject(AuthStore)) => {
    /** Carga los negocios a los que el usuario puede cambiar su sesión. */
    const load = (): Observable<Business[]> => {
      if (store.businesses().length > 0) return of(store.businesses());
      return loadForCompany(null);
    };

    /** Lista completa de la empresa (incluye suspendidos/archivados). */
    const loadForCompany = (companyId: string | null): Observable<Business[]> => {
      patchState(store, { loading: true, error: null });
      const source = companyId ? service.listByCompany(companyId) : service.list();
      return source.pipe(
        tap((businesses) => patchState(store, { businesses, loading: false, error: null })),
        catchError((error: Error) => {
          const message = error.message || 'No se pudieron cargar los negocios.';
          patchState(store, { loading: false, error: message });
          return of([]);
        }),
      );
    };

    return {
      load,
      loadForCompany,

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
    };
  }),
);
