import { DestroyRef, inject } from '@angular/core';
import type { Subscription } from 'rxjs';
import type { AutoCodeBindingOptions } from './code-generation.types';

const COMBINING_MARKS = /[\u0300-\u036f]/g;
const MAX_NUMERIC_LENGTH = 10;

/** Separa el texto en palabras ASCII sin acentos ni signos (ñ → n, á → a). */
function asciiWords(value: string): string[] {
  return (
    value
      .normalize('NFD')
      .replace(COMBINING_MARKS, '')
      .match(/[A-Za-z0-9]+/g) ?? []
  );
}

/**
 * Genera un código en minúsculas compatible con `^[a-z][a-z0-9_]{1,39}$`
 * (roles, puestos, negocios y listas de precio).
 */
export function generateLowerCode(name: string, maxLength = 40): string {
  const limit = Math.max(2, Math.trunc(maxLength));
  const base = asciiWords(name)
    .map((word) => word.toLowerCase())
    .join('_');
  if (base.length < 2) return '';
  let code = /^[a-z]/.test(base) ? base : `codigo_${base}`;
  if (code.length > limit) code = code.slice(0, limit).replace(/_+$/, '');
  return code.length >= 2 ? code : '';
}

/**
 * Genera un SKU/código en mayúsculas compatible con `^[A-Za-z0-9-]{2,32}$`
 * (productos, servicios, combos, cupones, ubicaciones y códigos de barras).
 */
export function generateSkuCode(name: string, maxLength = 32): string {
  const limit = Math.max(2, Math.trunc(maxLength));
  const base = asciiWords(name).join('-').toUpperCase();
  if (base.length < 2) return '';
  const code = base.slice(0, limit).replace(/-+$/, '');
  return code.length >= 2 ? code : '';
}

/**
 * Deriva un código numérico estable a partir del nombre (cuentas contables y
 * semillas de códigos de barras). Devuelve `length` dígitos, entre 1 y 10.
 */
export function generateNumericCode(name: string, length = 6): string {
  const words = asciiWords(name);
  if (words.length === 0) return '';
  const normalized = words.join('').toLowerCase();
  const limit = Math.min(MAX_NUMERIC_LENGTH, Math.max(1, Math.trunc(length)));
  let hash = 2166136261;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return String(hash >>> 0)
    .padStart(MAX_NUMERIC_LENGTH, '0')
    .slice(-limit);
}

/**
 * Autocompleta `code` cuando cambian los controles disparadores, sin pisar
 * una edición manual del usuario. Si el usuario vacía el código, la siguiente
 * escritura del nombre vuelve a sugerirlo. Debe llamarse en un contexto de
 * inyección (field initializer) para registrar la limpieza al destruir.
 */
export function bindAutoCode(
  options: AutoCodeBindingOptions,
  destroyRef: DestroyRef = inject(DestroyRef),
): void {
  const { code, generate, triggers } = options;
  const isEnabled = options.isEnabled ?? (() => !code.disabled);
  let lastGenerated: string | null = null;

  const sync = (): void => {
    if (!isEnabled() || code.disabled) return;
    const next = generate();
    const current = String(code.value ?? '');
    if (next === current) {
      lastGenerated = next;
      return;
    }
    if (current !== '' && current !== lastGenerated) return;
    lastGenerated = next;
    code.setValue(next);
  };

  const subscriptions: Subscription[] = triggers.map((control) =>
    control.valueChanges.subscribe(sync),
  );

  destroyRef.onDestroy(() => {
    for (const subscription of subscriptions) subscription.unsubscribe();
  });
}
