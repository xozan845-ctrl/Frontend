import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthStore } from '@domains/session/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { ClinicalRecordsState } from './clinical-records.state';

const initialState: ClinicalRecordsState = {
  partes: [],
  records: [],
  schemas: [],
  selectedParteId: null,
  loading: false,
  saving: false,
  error: null,
};

/**
 * Registros clínicos/genéricos por parte. El endpoint depende de la parte
 * seleccionada; este store compone la ruta y conserva el contexto del tenant.
 */
export const ClinicalRecordsStore = signalStore(
  withState(initialState),
  withMethods(
    (store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY), auth = inject(AuthStore)) => {
      const empresaId = () => auth.user()?.tenantId ?? '';

      const load = async (parteId?: string): Promise<void> => {
        const empresa = empresaId();
        if (!empresa) {
          patchState(store, { error: 'No hay empresa activa.' });
          return;
        }
        patchState(store, { loading: true, error: null });
        try {
          const [partes, schemas] = await firstValueFrom(
            forkJoin([
              repository
                .list(`/empresas/${empresa}/partes?limite=100`)
                .pipe(catchError(() => of([]))),
              repository
                .list(`/empresas/${empresa}/registros/esquemas`)
                .pipe(catchError(() => of([]))),
            ]),
          );
          const selected = parteId ?? store.selectedParteId() ?? partes[0]?.['id'];
          const records =
            selected !== undefined && selected !== null
              ? await firstValueFrom(
                  repository
                    .list(
                      `/empresas/${empresa}/partes/${encodeURIComponent(String(selected))}/registros`,
                    )
                    .pipe(catchError(() => of([]))),
                )
              : [];
          patchState(store, {
            partes,
            schemas,
            records,
            selectedParteId: selected !== undefined && selected !== null ? String(selected) : null,
            loading: false,
            error: null,
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'No se pudieron cargar los registros.';
          patchState(store, { loading: false, error: message });
        }
      };

      return {
        load,

        async selectParte(parteId: string): Promise<void> {
          await load(parteId);
        },

        /** Crea o reemplaza el JSON Schema de un tipo de registro. */
        async saveSchema(tipo: string, esquema: Record<string, unknown>): Promise<boolean> {
          const empresa = empresaId();
          if (!empresa || !tipo.trim()) {
            patchState(store, { error: 'Indica la empresa y el tipo de esquema.' });
            return false;
          }
          patchState(store, { saving: true, error: null });
          try {
            await firstValueFrom(
              repository.action(
                'PUT',
                `/empresas/${empresa}/registros/esquemas/${encodeURIComponent(tipo.trim())}`,
                { esquema },
              ),
            );
            patchState(store, { saving: false });
            await load();
            return true;
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'No se pudo guardar el esquema.';
            patchState(store, { saving: false, error: message });
            return false;
          }
        },

        async createRecord(payload: Record<string, unknown>): Promise<boolean> {
          const empresa = empresaId();
          const parteId = store.selectedParteId();
          if (!empresa || !parteId) {
            patchState(store, { error: 'Selecciona una parte antes de crear el registro.' });
            return false;
          }
          patchState(store, { saving: true, error: null });
          try {
            await firstValueFrom(
              repository.create(
                `/empresas/${empresa}/partes/${encodeURIComponent(parteId)}/registros`,
                payload,
              ),
            );
            patchState(store, { saving: false });
            await load(parteId);
            return true;
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'No se pudo crear el registro.';
            patchState(store, { saving: false, error: message });
            return false;
          }
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
