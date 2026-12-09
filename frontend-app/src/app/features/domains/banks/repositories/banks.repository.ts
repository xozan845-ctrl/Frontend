import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { BankAccount, CreateBankAccountPayload } from '../models/bank.model';

/** Contrato HTTP de cuentas bancarias (`/comercio/bancos-cuentas`). */
export interface BanksRepository {
  listAccounts(): Observable<BankAccount[]>;
  createAccount(payload: CreateBankAccountPayload): Observable<BankAccount>;
  updateAccount(id: string, payload: CreateBankAccountPayload): Observable<BankAccount>;
  removeAccount(id: string): Observable<void>;
}

/** Token de inyección del repositorio de bancos. */
export const BANKS_REPOSITORY = new InjectionToken<BanksRepository>('BANKS_REPOSITORY');
