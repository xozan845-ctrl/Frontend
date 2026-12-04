import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import type {
  CapabilityResourceConfig,
  ResourceRow,
  ResourceRowAction,
} from '../../models/resource-config.model';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { CapabilityResourceState } from './capability-resource.state';

const initialState: CapabilityResourceState = {
  rows: [],
  options: {},
  loading: false,
  saving: false,
  error: null,
  loadedConfigId: null,
};

/**
 * Estado de una pantalla declarativa por capacidad. No conoce reglas de rubro:
 * la configuración decide endpoint, columnas, campos y acciones.
 */
export const CapabilityResourceStore = signalStore(
  withState(initialState),
  withMethods((store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY)) => {
    /** Carga filas y opciones remotas de los selects. */
    const load = async (config: CapabilityResourceConfig, force = false): Promise<void> => {
      if (!force && store.loadedConfigId() === config.id) return;

      patchState(store, { loading: true, error: null });

      try {
        const fieldsWithOptions = config.fields.filter(
          (field) => field.optionsSource && field.optionsSource.endpoint,
        );
        const rows$ = repository.list(config.endpoint);
        if (fieldsWithOptions.length === 0) {
          const rows = await firstValueFrom(rows$);
          patchState(store, {
            rows,
            options: {},
            loading: false,
            loadedConfigId: config.id,
            error: null,
          });
          return;
        }

        const options$ = fieldsWithOptions.map((field) =>
          repository.options(field.optionsSource!.endpoint).pipe(catchError(() => of([]))),
        );
        const [rows, ...optionLists] = await firstValueFrom(forkJoin([rows$, ...options$]));
        const options: Record<string, ResourceRow[]> = {};
        fieldsWithOptions.forEach((field, index) => {
          options[field.key] = optionLists[index] as ResourceRow[];
        });
        patchState(store, {
          rows: rows as ResourceRow[],
          options,
          loading: false,
          loadedConfigId: config.id,
          error: null,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo cargar la pantalla.';
        patchState(store, { loading: false, error: message });
      }
    };

    return {
      load,

      /** Alta de un registro; recarga la lista al terminar. */
      async create(
        config: CapabilityResourceConfig,
        payload: Record<string, unknown>,
      ): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await firstValueFrom(
            repository.create(config.createEndpoint ?? config.endpoint, {
              ...config.defaultPayload,
              ...payload,
            }),
          );
          patchState(store, { saving: false });
          await load(config, true);
          return true;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'No se pudo guardar el registro.';
          patchState(store, { saving: false, error: message });
          return false;
        }
      },

      /** Edición de un registro existente (`PATCH endpoint/:id`). */
      async update(
        config: CapabilityResourceConfig,
        id: string,
        payload: Record<string, unknown>,
      ): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await firstValueFrom(
            repository.action('PATCH', `${config.endpoint}/${encodeURIComponent(id)}`, payload),
          );
          patchState(store, { saving: false });
          await load(config, true);
          return true;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'No se pudo actualizar el registro.';
          patchState(store, { saving: false, error: message });
          return false;
        }
      },

      /** Acción por fila (cancelar, finalizar, pausar, etc.). */
      async runAction(
        config: CapabilityResourceConfig,
        action: ResourceRowAction,
        row: ResourceRow,
      ): Promise<boolean> {
        const id = row['id'];
        if (id === undefined || id === null) return false;
        patchState(store, { saving: true, error: null });
        try {
          await firstValueFrom(
            repository.action(
              action.method,
              action.path.replace('{id}', encodeURIComponent(String(id))),
              action.payload,
            ),
          );
          patchState(store, { saving: false });
          await load(config, true);
          return true;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'No se pudo ejecutar la acción.';
          patchState(store, { saving: false, error: message });
          return false;
        }
      },

      /** Opciones cargadas para un campo. */
      optionsFor(key: string): ResourceRow[] {
        return store.options()[key] ?? [];
      },

      reset(): void {
        patchState(store, initialState);
      },
    };
  }),
);
