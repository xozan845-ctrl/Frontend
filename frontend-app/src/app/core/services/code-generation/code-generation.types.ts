import type { AbstractControl } from '@angular/forms';

/** Opciones de sincronización de un código autogenerado a partir de controles del formulario. */
export interface AutoCodeBindingOptions {
  /** Controles cuyo cambio recalcula el código sugerido (nombre, simbología…). */
  triggers: readonly AbstractControl[];
  /** Control del código/SKU que se autocompleta. */
  code: AbstractControl;
  /** Calcula el siguiente código sugerido; devuelve '' si aún no hay datos suficientes. */
  generate: () => string;
  /** Permite desactivar la sugerencia (por ejemplo, en modo edición). */
  isEnabled?: () => boolean;
}
