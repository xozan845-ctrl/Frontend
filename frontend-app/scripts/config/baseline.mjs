/**
 * config/baseline.mjs — Deuda arquitectónica aceptada.
 *
 * GENERADO por `npm run rules:baseline`. Cada clave es un hallazgo que ya
 * existía al introducir el motor. El check falla ante hallazgos NUEVOS.
 * Elimina entradas al corregir la deuda; no las añadas para silenciar
 * violaciones nuevas.
 */
export const baseline = {
  'architecture-types': [],
  'architecture-layers': [
    'src/app/features/applications/logistica/state/logistica-dashboard/logistica-dashboard.store.ts|R-AR-23|mock:../../mocks/logistica.mocks',
  ],
  'architecture-lifecycle': [],
  'architecture-config': [],
  'architecture-packaging': [],
  'presentation-guards': [],
  'performance-guards': [],
};

/** Claves aceptadas para una suite (para validar el propio baseline). */
export function baselineFor(suiteId) {
  return new Set(baseline[suiteId] ?? []);
}
