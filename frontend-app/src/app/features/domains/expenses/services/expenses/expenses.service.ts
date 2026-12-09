import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptExpenseFromBackend,
  adaptExpensesFromBackend,
  expenseToPayload,
} from '../../adapters/expenses/expenses-api.adapter';
import type { CreateExpensePayload, ExpenseRecord } from '../../models/expense.model';
import type { ExpensesRepository } from '../../repositories/expenses.repository';

/** Adaptador HTTP de gastos contra `/comercio/gastos`. */
@Injectable({ providedIn: 'root' })
export class ExpensesService implements ExpensesRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.commerceExpenses}`;

  listExpenses(): Observable<ExpenseRecord[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptExpensesFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los gastos.')),
    );
  }

  createExpense(payload: CreateExpensePayload): Observable<ExpenseRecord> {
    return this.http.post<unknown>(this.endpoint, expenseToPayload(payload)).pipe(
      map((response) => this.requireExpense(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el gasto.')),
    );
  }

  updateExpense(id: string, payload: CreateExpensePayload): Observable<ExpenseRecord> {
    return this.http
      .patch<unknown>(`${this.endpoint}/${encodeURIComponent(id)}`, expenseToPayload(payload))
      .pipe(
        map((response) => this.requireExpense(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el gasto.')),
      );
  }

  payExpense(id: string): Observable<ExpenseRecord> {
    return this.http.post<unknown>(`${this.endpoint}/${encodeURIComponent(id)}/pagar`, {}).pipe(
      map((response) => this.requireExpense(response)),
      catchError((error) => this.fail(error, 'No se pudo marcar el gasto como pagado.')),
    );
  }

  cancelExpense(id: string): Observable<ExpenseRecord> {
    return this.http.post<unknown>(`${this.endpoint}/${encodeURIComponent(id)}/cancelar`, {}).pipe(
      map((response) => this.requireExpense(response)),
      catchError((error) => this.fail(error, 'No se pudo cancelar el gasto.')),
    );
  }

  removeExpense(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el gasto.')));
  }

  private requireExpense(response: unknown): ExpenseRecord {
    const expense = adaptExpenseFromBackend(response);
    if (!expense) throw new Error('No se pudo interpretar el gasto.');
    return expense;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
