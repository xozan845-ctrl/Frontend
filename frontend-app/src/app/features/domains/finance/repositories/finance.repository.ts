import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CashClosure,
  CashMovement,
  CashPaymentMethod,
  CashTransfer,
  CreateCashClosurePayload,
  CreateCashMovementPayload,
  CreateCashPaymentMethodPayload,
  CreateCashTransferPayload,
  CreatePettyCashMovementPayload,
  PettyCashFund,
  PettyCashMovement,
} from '../models/finance.model';

/** Contrato HTTP de caja (`/comercio/caja/*`). */
export interface FinanceRepository {
  listCashMovements(): Observable<CashMovement[]>;
  createCashMovement(payload: CreateCashMovementPayload): Observable<CashMovement>;
  annulCashMovement(id: string): Observable<CashMovement>;
  removeCashMovement(id: string): Observable<void>;

  listPaymentMethods(): Observable<CashPaymentMethod[]>;
  createPaymentMethod(payload: CreateCashPaymentMethodPayload): Observable<CashPaymentMethod>;
  updatePaymentMethod(id: string, changes: Record<string, unknown>): Observable<CashPaymentMethod>;
  removePaymentMethod(id: string): Observable<void>;

  listClosures(): Observable<CashClosure[]>;
  createClosure(payload: CreateCashClosurePayload): Observable<CashClosure>;

  getPettyFund(): Observable<PettyCashFund>;
  savePettyFund(amount: number, responsible: string): Observable<PettyCashFund>;
  listPettyMovements(): Observable<PettyCashMovement[]>;
  createPettyMovement(payload: CreatePettyCashMovementPayload): Observable<PettyCashMovement>;

  listTransfers(): Observable<CashTransfer[]>;
  createTransfer(payload: CreateCashTransferPayload): Observable<CashTransfer>;
  annulTransfer(id: string): Observable<CashTransfer>;
}

/** Token de inyección del repositorio de caja. */
export const FINANCE_REPOSITORY = new InjectionToken<FinanceRepository>('FINANCE_REPOSITORY');
