export type AccountingTab = 'cuentas' | 'asientos' | 'libro' | 'proyecciones';

export interface LedgerAccount {
  code: string;
  name: string;
  type: string;
  nature: string;
  level: number;
  status: string;
}

export interface JournalLine {
  accountCode: string;
  debit: number;
  credit: number;
  concept: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  concept: string;
  type: string;
  currency: string;
  status: string;
  createdBy: string;
  createdAt: string;
  debit: number;
  credit: number;
  lines: readonly JournalLine[];
}

export interface LedgerMovement {
  date: string;
  concept: string;
  debit: number;
  credit: number;
}

export interface LedgerBook {
  account: LedgerAccount | null;
  openingBalance: number;
  closingBalance: number;
  movements: readonly LedgerMovement[];
}

export interface FinancialKpis {
  period: string;
  gmv: number;
  paidOrders: number;
  deliveredOrders: number;
  commissionIncome: number;
  returns: number;
  activeSellers: number;
}

export interface FinancialAlert {
  layer: string;
  frequency: string;
  indicator: string;
  status: string;
  threshold: string;
  value: number | null;
  action: string;
}

export interface FinancialDashboard {
  period: string;
  kpis: FinancialKpis;
  alerts: readonly FinancialAlert[];
}

export interface ProjectionSummary {
  id: string;
  name: string;
  horizonMonths: number;
  createdAt: string;
}

export interface BreakEven {
  cashBreakEven: number;
  ordersBreakEven: number;
  safetyMargin: readonly number[];
}

export interface AccountingMutationResult {
  ok: boolean;
  message?: string;
}
