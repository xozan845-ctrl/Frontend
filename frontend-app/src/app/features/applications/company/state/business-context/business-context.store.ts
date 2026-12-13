import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, Observable, of, pipe } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import {
  VERTICAL_PACK_REPOSITORY,
  type Pack,
  type Vertical,
} from '@domains/capabilities/public-api';
import { AuthStore } from '../../../auth/public-api';
import type { Business, BusinessStatus, CreateBusinessData } from '../../models/business.model';
import { BusinessContextService } from '../../services/business-context/business-context.service';
import type { BusinessContextState } from './business-context.state';

const initialState: BusinessContextState = {
  businesses: [],
  verticals: [],
  packs: [],
  loading: false,
  catalogLoading: false,
  saving: false,
  error: null,
  saveError: null,
};

/** Un negocio archivado o inactivo no se ofrece en el selector de contexto. */
function isSelectable(business: Business): boolean {
  return !business.status || business.status === 'activo';
}

function statusLabel(business: Business): string {
  if (business.status === 'archivado' || business.status === 'inactivo') return 'Archivado';
  if (business.status === 'suspendido') return 'Suspendido';
  return 'Activo';
}

function canArchive(business: Business, activeBusinessId: string): boolean {
  return business.status !== 'archivado' && !business.isDefault && business.id !== activeBusinessId;
}

function canRestore(business: Business): boolean {
  return business.status === 'archivado' || business.status === 'suspendido';
}

/**
 * Contexto de negocio del workspace empresarial. Mantiene la lista, el negocio
 * activo, el catálogo vertical/pack para el alta y la sesión actualizada; la
 * página solo consume señales (R-ST-3).
 */
export const BusinessContextStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ businesses, packs }) => {
    const auth = inject(AuthStore);
    return {
      options: computed(() =>
        businesses()
          .filter(isSelectable)
          .map((business) => ({ id: business.id, label: business.name })),
      ),
      availablePacks: computed(() => packs().filter((pack) => pack.config['legacy'] !== true)),
      businessRows: computed(() => {
        const activeId = auth.user()?.negocioId ?? '';
        return businesses().map((business) => ({
          ...business,
          isActive: business.id === activeId,
          statusLabel: statusLabel(business),
          canArchive: canArchive(business, activeId),
          canRestore: canRestore(business),
        }));
      }),
      activeBusinessId: computed(() => auth.user()?.negocioId ?? ''),
      defaultBusiness: computed(
        () =>
          businesses().find((business) => business.isDefault && isSelectable(business)) ??
          businesses().find(isSelectable) ??
          null,
      ),
    };
  }),
  withMethods(
    (
      store,
      service = inject(BusinessContextService),
      auth = inject(AuthStore),
      verticalPackRepo = inject(VERTICAL_PACK_REPOSITORY),
    ) => {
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

      const loadVerticals = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { catalogLoading: true, saveError: null })),
          switchMap(() =>
            verticalPackRepo.listVerticals().pipe(
              tap((verticals: Vertical[]) =>
                patchState(store, { verticals, catalogLoading: false, saveError: null }),
              ),
              catchError((error: Error) => {
                const message = error.message || 'No se pudieron cargar las verticales.';
                patchState(store, { catalogLoading: false, saveError: message });
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      const loadPacks = rxMethod<string>(
        pipe(
          tap(() => patchState(store, { catalogLoading: true, packs: [], saveError: null })),
          switchMap((verticalCode) =>
            verticalPackRepo.listPacks(verticalCode).pipe(
              tap((packs: Pack[]) =>
                patchState(store, { packs, catalogLoading: false, saveError: null }),
              ),
              catchError((error: Error) => {
                const message = error.message || 'No se pudieron cargar los packs.';
                patchState(store, { catalogLoading: false, packs: [], saveError: message });
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      return {
        load,
        loadForCompany,
        loadVerticals,
        loadPacks,

        /** Crea un negocio y refresca la lista de la empresa. */
        create(companyId: string, data: CreateBusinessData): Observable<Business | null> {
          patchState(store, { saving: true, saveError: null });
          return service.create(companyId, data).pipe(
            switchMap((created) => loadForCompany(companyId).pipe(map(() => created))),
            tap(() => patchState(store, { saving: false, saveError: null })),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo crear el negocio.';
              patchState(store, { saving: false, saveError: message });
              return of(null);
            }),
          );
        },

        /** Activa, suspende o archiva un negocio y refresca la lista. */
        changeStatus(
          companyId: string,
          businessId: string,
          status: BusinessStatus,
        ): Observable<Business | null> {
          patchState(store, { saving: true, saveError: null });
          return service.changeStatus(companyId, businessId, status).pipe(
            switchMap((updated) => loadForCompany(companyId).pipe(map(() => updated))),
            tap(() => patchState(store, { saving: false, saveError: null })),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar el negocio.';
              patchState(store, { saving: false, saveError: message });
              return of(null);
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

        clearSaveError(): void {
          patchState(store, { saveError: null });
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
