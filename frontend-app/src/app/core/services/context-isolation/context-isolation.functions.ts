import { DestroyRef, inject } from '@angular/core';
import { getState, patchState, signalStoreFeature, withHooks } from '@ngrx/signals';
import { ContextIsolationService } from './context-isolation.service';

/** Cada store conserva su estado inicial y libera el registro al destruirse. */
export function withContextIsolation() {
  return signalStoreFeature(
    withHooks({
      onInit(store) {
        const initial = getState(store);
        const unregister = inject(ContextIsolationService).register(() =>
          patchState(store, initial),
        );
        inject(DestroyRef).onDestroy(unregister);
      },
    }),
  );
}
