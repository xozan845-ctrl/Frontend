import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CreateExpensePayload, ExpenseRecord } from '../models/expense.model';

/** Contrato HTTP de gastos (`/comercio/gastos`). */
export interface ExpensesRepository {
  listExpenses(): Observable<ExpenseRecord[]>;
  createExpense(payload: CreateExpensePayload): Observable<ExpenseRecord>;
  updateExpense(id: string, payload: CreateExpensePayload): Observable<ExpenseRecord>;
  payExpense(id: string): Observable<ExpenseRecord>;
  cancelExpense(id: string): Observable<ExpenseRecord>;
  removeExpense(id: string): Observable<void>;
}

/** Token de inyección del repositorio de gastos. */
export const EXPENSES_REPOSITORY = new InjectionToken<ExpensesRepository>('EXPENSES_REPOSITORY');
