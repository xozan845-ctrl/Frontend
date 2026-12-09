import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptBankAccountFromBackend,
  adaptBankAccountsFromBackend,
  bankAccountToPayload,
} from '../../adapters/banks/banks-api.adapter';
import type { BankAccount, CreateBankAccountPayload } from '../../models/bank.model';
import type { BanksRepository } from '../../repositories/banks.repository';

/** Adaptador HTTP de cuentas bancarias contra `/comercio/bancos-cuentas`. */
@Injectable({ providedIn: 'root' })
export class BanksService implements BanksRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.commerceBanks}`;

  listAccounts(): Observable<BankAccount[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptBankAccountsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las cuentas bancarias.')),
    );
  }

  createAccount(payload: CreateBankAccountPayload): Observable<BankAccount> {
    return this.http.post<unknown>(this.endpoint, bankAccountToPayload(payload)).pipe(
      map((response) => this.requireAccount(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar la cuenta bancaria.')),
    );
  }

  updateAccount(id: string, payload: CreateBankAccountPayload): Observable<BankAccount> {
    return this.http
      .patch<unknown>(`${this.endpoint}/${encodeURIComponent(id)}`, bankAccountToPayload(payload))
      .pipe(
        map((response) => this.requireAccount(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la cuenta bancaria.')),
      );
  }

  removeAccount(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la cuenta bancaria.')));
  }

  private requireAccount(response: unknown): BankAccount {
    const account = adaptBankAccountFromBackend(response);
    if (!account) throw new Error('No se pudo interpretar la cuenta bancaria.');
    return account;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
