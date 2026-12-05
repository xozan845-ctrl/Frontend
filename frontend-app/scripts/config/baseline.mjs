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
    'src/app/features/applications/billing/pages/invoice-detail/invoice-detail.component.ts|R-AR-23|fixture:../../constants/billing.fixtures',
    'src/app/features/applications/billing/pages/invoices/invoices.component.ts|R-AR-23|fixture:../../constants/billing.fixtures',
    'src/app/features/applications/billing/pages/new-invoice/new-invoice.component.ts|R-AR-23|fixture:../../constants/billing.fixtures',
    'src/app/features/applications/logistica/state/logistica-dashboard/logistica-dashboard.store.ts|R-AR-23|mock:../../mocks/logistica.mocks',
    'src/app/features/domains/banks/state/banks/banks.store.ts|R-AR-23|localStorage',
    'src/app/features/domains/company-sales/state/company-sales/company-sales.store.ts|R-AR-23|localStorage',
    'src/app/features/domains/expenses/state/expenses/expenses.store.ts|R-AR-23|localStorage',
    'src/app/features/domains/finance/state/finance/finance.store.ts|R-AR-23|localStorage',
    'src/app/features/domains/purchases/state/purchases/purchases.store.ts|R-AR-23|localStorage',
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
