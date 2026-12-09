import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  LedgerAccount,
  LedgerBook,
  ProjectionSummary,
} from '../models/company-accounting.model';

export interface CreateAccountPayload {
  code: string;
  name: string;
  type: string;
  nature: string;
}

export interface CreateJournalPayload {
  date: string;
  concept: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
}

/** Contrato HTTP de contabilidad y proyecciones. */
export interface CompanyAccountingRepository {
  listAccounts(): Observable<LedgerAccount[]>;
  createAccount(payload: CreateAccountPayload): Observable<LedgerAccount>;
  listJournals(): Observable<JournalEntry[]>;
  createJournal(payload: CreateJournalPayload): Observable<JournalEntry>;
  annulJournal(id: string): Observable<JournalEntry>;
  getLedger(account: string): Observable<LedgerBook>;
  getDashboard(): Observable<FinancialDashboard>;
  listProjections(): Observable<ProjectionSummary[]>;
  getBreakEven(): Observable<BreakEven>;
}

export const COMPANY_ACCOUNTING_REPOSITORY = new InjectionToken<CompanyAccountingRepository>(
  'CompanyAccountingRepository',
);
