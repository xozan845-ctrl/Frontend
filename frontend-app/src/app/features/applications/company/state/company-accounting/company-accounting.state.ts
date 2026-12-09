import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  LedgerAccount,
  LedgerBook,
  ProjectionSummary,
} from '../../models/company-accounting.model';

export interface CompanyAccountingState {
  accounts: LedgerAccount[];
  journals: JournalEntry[];
  ledger: LedgerBook;
  dashboard: FinancialDashboard | null;
  projections: ProjectionSummary[];
  breakEven: BreakEven;
  selectedAccount: string;
  loading: boolean;
  saving: boolean;
  error: string | null;
}
