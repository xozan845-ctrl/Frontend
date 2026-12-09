import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { TAX_REPOSITORY } from '../../repositories/company-tax.repository';
import type { TaxMutationResult } from '../../models/company-tax.model';
import type { TaxState } from './company-tax.state';

const initialState: TaxState = {
  jurisdictions: [],
  declarations: [],
  rates: [],
  selectedJurisdiction: '',
  loading: false,
  saving: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Impuestos de empresa contra `/finanzas/jurisdicciones` y `/finanzas/declaraciones`. */
export const TaxStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    activeJurisdictions: computed(() => store.jurisdictions().filter((item) => item.active)),
    pendingDeclarations: computed(
      () => store.declarations().filter((item) => item.status !== 'pagada').length,
    ),
    totalVatPayable: computed(
      () =>
        Math.round(
          store
            .declarations()
            .filter((item) => item.status !== 'pagada')
            .reduce((sum, item) => sum + item.vatPayable, 0) * 100,
        ) / 100,
    ),
    totalIncomeTaxPayable: computed(
      () =>
        Math.round(
          store
            .declarations()
            .filter((item) => item.status !== 'pagada')
            .reduce((sum, item) => sum + item.incomeTaxPayable, 0) * 100,
        ) / 100,
    ),
    selectedRates: computed(() => store.rates()),
  })),
  withMethods(
    (store, repo = inject(TAX_REPOSITORY), notificationService = inject(NotificationService)) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const [jurisdictions, declarations] = await Promise.all([
            firstValueFrom(repo.listJurisdictions()),
            firstValueFrom(repo.listDeclarations()),
          ]);
          const selected = store.selectedJurisdiction() || jurisdictions[0]?.code || '';
          patchState(store, {
            jurisdictions,
            declarations,
            selectedJurisdiction: selected,
            loading: false,
            error: null,
          });
          if (selected) await this.selectJurisdiction(selected);
        } catch (error) {
          const message = describeError(error, 'No se pudieron cargar los impuestos.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      async selectJurisdiction(code: string): Promise<void> {
        patchState(store, { selectedJurisdiction: code, saving: true, error: null });
        try {
          const rates = await firstValueFrom(repo.listRates(code));
          patchState(store, { rates, saving: false, error: null });
        } catch (error) {
          const message = describeError(error, 'No se pudieron cargar las tasas.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
        }
      },

      async saveJurisdiction(
        code: string,
        payload: { name: string; active: boolean; vatRate: number; incomeTaxRate: number },
      ): Promise<TaxMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(repo.updateJurisdiction(code, payload));
          patchState(store, {
            jurisdictions: store
              .jurisdictions()
              .map((item) => (item.code === code ? updated : item)),
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Jurisdicción actualizada.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar la jurisdicción.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async saveRates(
        code: string,
        rates: readonly {
          code: string;
          name: string;
          rate: number;
          exempt: boolean;
          active: boolean;
        }[],
      ): Promise<TaxMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const saved = await firstValueFrom(repo.saveRates(code, rates));
          patchState(store, { rates: saved, saving: false, error: null });
          notificationService.showSuccess('Tasas guardadas.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudieron guardar las tasas.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async generateDeclarations(): Promise<TaxMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          await firstValueFrom(repo.generateDeclarations());
          const declarations = await firstValueFrom(repo.listDeclarations());
          patchState(store, { declarations, saving: false, error: null });
          notificationService.showSuccess('Declaraciones generadas.');
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudieron generar las declaraciones.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      async presentDeclaration(id: string): Promise<TaxMutationResult> {
        return this.updateDeclaration(
          id,
          () => repo.presentDeclaration(id),
          'Declaración presentada.',
        );
      },

      async payDeclaration(id: string): Promise<TaxMutationResult> {
        return this.updateDeclaration(id, () => repo.payDeclaration(id), 'Declaración pagada.');
      },

      async updateDeclaration(
        id: string,
        operation: () => ReturnType<typeof repo.presentDeclaration>,
        successMessage: string,
      ): Promise<TaxMutationResult> {
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(operation());
          patchState(store, {
            declarations: store.declarations().map((item) => (item.id === id ? updated : item)),
            saving: false,
            error: null,
          });
          notificationService.showSuccess(successMessage);
          return { ok: true };
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar la declaración.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return { ok: false, message };
        }
      },
    }),
  ),
);
