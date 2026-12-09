import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptAccountsFromBackend,
  adaptAccountFromBackend,
  adaptBreakEvenFromBackend,
  adaptDashboardFromBackend,
  adaptJournalFromBackend,
  adaptJournalsFromBackend,
  adaptLedgerBookFromBackend,
  adaptProjectionsFromBackend,
  journalToPayload,
} from '../../adapters/company-accounting/company-accounting.adapter';
import type {
  BreakEven,
  FinancialDashboard,
  JournalEntry,
  LedgerAccount,
  LedgerBook,
  ProjectionSummary,
} from '../../models/company-accounting.model';
import type {
  CompanyAccountingRepository,
  CreateAccountPayload,
  CreateJournalPayload,
} from '../../repositories/company-accounting.repository';

/** Adaptador HTTP de contabilidad y proyecciones. */
@Injectable({ providedIn: 'root' })
export class CompanyAccountingService implements CompanyAccountingRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoints = environment.apiConfig.endpoints;
  private readonly base = environment.apiUrl;

  listAccounts(): Observable<LedgerAccount[]> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.financeAccounts}`).pipe(
      map((response) => adaptAccountsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las cuentas.')),
    );
  }

  createAccount(payload: CreateAccountPayload): Observable<LedgerAccount> {
    return this.http
      .post<unknown>(`${this.base}${this.endpoints.financeAccounts}`, {
        codigo: payload.code.trim(),
        nombre: payload.name.trim(),
        tipo: payload.type,
        naturaleza: payload.nature,
      })
      .pipe(
        map((response) => this.requireAccount(response)),
        catchError((error) => this.fail(error, 'No se pudo crear la cuenta.')),
      );
  }

  listJournals(): Observable<JournalEntry[]> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.financeJournal}`).pipe(
      map((response) => adaptJournalsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los asientos.')),
    );
  }

  createJournal(payload: CreateJournalPayload): Observable<JournalEntry> {
    return this.http
      .post<unknown>(`${this.base}${this.endpoints.financeJournal}`, journalToPayload(payload))
      .pipe(
        map((response) => this.requireJournal(response)),
        catchError((error) => this.fail(error, 'No se pudo crear el asiento.')),
      );
  }

  annulJournal(id: string): Observable<JournalEntry> {
    return this.http
      .post<unknown>(
        `${this.base}${this.endpoints.financeJournal}/${encodeURIComponent(id)}/anular`,
        {},
      )
      .pipe(
        map((response) => this.requireJournal(response)),
        catchError((error) => this.fail(error, 'No se pudo anular el asiento.')),
      );
  }

  getLedger(account: string): Observable<LedgerBook> {
    return this.http
      .get<unknown>(`${this.base}${this.endpoints.financeLedger}/${encodeURIComponent(account)}`)
      .pipe(
        map((response) => adaptLedgerBookFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar el libro mayor.')),
      );
  }

  getDashboard(): Observable<FinancialDashboard> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.financeDashboard}`).pipe(
      map((response) => {
        const dashboard = adaptDashboardFromBackend(response);
        if (!dashboard) throw new Error('No se pudo interpretar el tablero.');
        return dashboard;
      }),
      catchError((error) => this.fail(error, 'No se pudo cargar el tablero financiero.')),
    );
  }

  listProjections(): Observable<ProjectionSummary[]> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.financeProjections}`).pipe(
      map((response) => adaptProjectionsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las proyecciones.')),
    );
  }

  getBreakEven(): Observable<BreakEven> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.financeBreakEven}`).pipe(
      map((response) => adaptBreakEvenFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar el punto de equilibrio.')),
    );
  }

  private requireAccount(response: unknown): LedgerAccount {
    const account = adaptAccountFromBackend(response);
    if (!account) throw new Error('No se pudo interpretar la cuenta.');
    return account;
  }

  private requireJournal(response: unknown): JournalEntry {
    const journal = adaptJournalFromBackend(response);
    if (!journal) throw new Error('No se pudo interpretar el asiento.');
    return journal;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
