import { computed, inject } from '@angular/core';
import { signalStore, withComputed } from '@ngrx/signals';
import { BusinessSetupStore } from '@domains/businesses/public-api';
import { WORKSPACE_MODULES } from '@core/workspace/constants/workspace-modules.constants';
import { parseFormConfiguration } from '@shared/ui/schema-form/schema-form.adapter';

/** Vista de lectura del catálogo; no concede acceso a módulos operativos. */
export const PackPreviewStore = signalStore(
  withComputed((_store, setup = inject(BusinessSetupStore)) => ({
    configuration: computed(() => {
      const configuration = parseFormConfiguration(setup.selectedPack()?.config);
      return {
        ...configuration,
        forms: configuration.forms.filter((form) =>
          WORKSPACE_MODULES.some((module) => module.featureKey === form.featureKey),
        ),
      };
    }),
  })),
);
