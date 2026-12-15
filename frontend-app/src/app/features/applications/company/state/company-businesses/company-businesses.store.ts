import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, Observable, forkJoin, of, pipe } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import {
  VERTICAL_PACK_REPOSITORY,
  type Pack,
  type Vertical,
} from '@domains/capabilities/public-api';
import type { Business, BusinessStatus, CreateBusinessData } from '../../models/business.model';
import { CompanyBusinessesService } from '../../services/company-businesses/company-businesses.service';
import { BusinessContextStore } from '../business-context/business-context.store';
import type { CompanyBusinessesState } from './company-businesses.state';

const initialState: CompanyBusinessesState = {
  businesses: [],
  verticals: [],
  packs: [],
  loading: false,
  catalogLoading: false,
  saving: false,
  error: null,
  saveError: null,
  saveErrorRequiresPlan: false,
};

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
 * Estado de la página lazy de negocios: listado completo, catálogo
 * vertical → pack, alta y cambios de estado. El selector del shell vive en
 * `BusinessContextStore`; aquí se refresca con `reload()` tras cada mutación.
 */
export const CompanyBusinessesStore = signalStore(
  withState(initialState),
  withComputed((store) => {
    const businessContext = inject(BusinessContextStore);
    return {
      availablePacks: computed(() =>
        store.packs().filter((pack) => pack.config['legacy'] !== true),
      ),
      businessRows: computed(() => {
        const activeId = businessContext.activeBusinessId();
        return store.businesses().map((business) => ({
          ...business,
          isActive: business.id === activeId,
          statusLabel: statusLabel(business),
          canArchive: canArchive(business, activeId),
          canRestore: canRestore(business),
        }));
      }),
    };
  }),
  withMethods(
    (
      store,
      service = inject(CompanyBusinessesService),
      businessContext = inject(BusinessContextStore),
      verticalPackRepo = inject(VERTICAL_PACK_REPOSITORY),
    ) => {
      const load = (companyId: string): Observable<Business[]> => {
        patchState(store, { loading: true, error: null });
        return service.listByCompany(companyId).pipe(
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
        loadVerticals,
        loadPacks,

        /** Crea un negocio y refresca la lista y el selector del shell. */
        create(companyId: string, data: CreateBusinessData): Observable<Business | null> {
          patchState(store, { saving: true, saveError: null, saveErrorRequiresPlan: false });
          return service.create(companyId, data).pipe(
            switchMap((created) =>
              forkJoin([load(companyId), businessContext.reload()]).pipe(map(() => created)),
            ),
            tap(() =>
              patchState(store, { saving: false, saveError: null, saveErrorRequiresPlan: false }),
            ),
            catchError((error: Error) => {
              const failure = error as Error & { requiresPlan?: boolean };
              const message = failure.message || 'No se pudo crear el negocio.';
              patchState(store, {
                saving: false,
                saveError: message,
                saveErrorRequiresPlan: failure.requiresPlan === true,
              });
              return of(null);
            }),
          );
        },

        /** Renombra un negocio y refresca lista y selector. */
        rename(companyId: string, businessId: string, name: string): Observable<Business | null> {
          patchState(store, { saving: true, saveError: null, saveErrorRequiresPlan: false });
          return service.rename(companyId, businessId, name).pipe(
            switchMap((updated) =>
              forkJoin([load(companyId), businessContext.reload()]).pipe(map(() => updated)),
            ),
            tap(() => patchState(store, { saving: false, saveError: null })),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo renombrar el negocio.';
              patchState(store, {
                saving: false,
                saveError: message,
                saveErrorRequiresPlan: false,
              });
              return of(null);
            }),
          );
        },

        /** Activa, suspende o archiva un negocio y refresca lista y selector. */
        changeStatus(
          companyId: string,
          businessId: string,
          status: BusinessStatus,
        ): Observable<Business | null> {
          patchState(store, { saving: true, saveError: null, saveErrorRequiresPlan: false });
          return service.changeStatus(companyId, businessId, status).pipe(
            switchMap((updated) =>
              forkJoin([load(companyId), businessContext.reload()]).pipe(map(() => updated)),
            ),
            tap(() => patchState(store, { saving: false, saveError: null })),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar el negocio.';
              patchState(store, {
                saving: false,
                saveError: message,
                saveErrorRequiresPlan: false,
              });
              return of(null);
            }),
          );
        },

        clearSaveError(): void {
          patchState(store, { saveError: null, saveErrorRequiresPlan: false });
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
