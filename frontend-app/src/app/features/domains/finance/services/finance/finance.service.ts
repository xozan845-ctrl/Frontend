import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptCashClosureFromBackend,
  adaptCashClosuresFromBackend,
  adaptCashMovementFromBackend,
  adaptCashMovementsFromBackend,
  adaptCashTransferFromBackend,
  adaptCashTransfersFromBackend,
  adaptPaymentMethodFromBackend,
  adaptPaymentMethodsFromBackend,
  adaptPettyFundFromBackend,
  adaptPettyMovementFromBackend,
  adaptPettyMovementsFromBackend,
  cashClosureToPayload,
  cashMovementToPayload,
  cashTransferToPayload,
  paymentMethodToPayload,
  pettyFundToPayload,
  pettyMovementToPayload,
} from '../../adapters/finance/finance-api.adapter';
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
} from '../../models/finance.model';
import type { FinanceRepository } from '../../repositories/finance.repository';

/** Adaptador HTTP de caja contra `/comercio/caja/*`. */
@Injectable({ providedIn: 'root' })
export class FinanceService implements FinanceRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoints = environment.apiConfig.endpoints;
  private readonly base = environment.apiUrl;
  private readonly movementsEndpoint = `${this.base}${this.endpoints.commerceCashMovements}`;
  private readonly methodsEndpoint = `${this.base}${this.endpoints.commercePaymentMethods}`;
  private readonly closuresEndpoint = `${this.base}${this.endpoints.commerceCashClosures}`;
  private readonly pettyFundEndpoint = `${this.base}${this.endpoints.commercePettyFund}`;
  private readonly pettyMovementsEndpoint = `${this.base}${this.endpoints.commercePettyMovements}`;
  private readonly transfersEndpoint = `${this.base}${this.endpoints.commerceCashTransfers}`;

  listCashMovements(): Observable<CashMovement[]> {
    return this.http.get<unknown>(this.movementsEndpoint).pipe(
      map((response) => adaptCashMovementsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los movimientos de caja.')),
    );
  }

  createCashMovement(payload: CreateCashMovementPayload): Observable<CashMovement> {
    return this.http.post<unknown>(this.movementsEndpoint, cashMovementToPayload(payload)).pipe(
      map((response) => this.requireMovement(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el movimiento de caja.')),
    );
  }

  annulCashMovement(id: string): Observable<CashMovement> {
    return this.http
      .post<unknown>(`${this.movementsEndpoint}/${encodeURIComponent(id)}/anular`, {})
      .pipe(
        map((response) => this.requireMovement(response)),
        catchError((error) => this.fail(error, 'No se pudo anular el movimiento.')),
      );
  }

  removeCashMovement(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.movementsEndpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el movimiento.')));
  }

  listPaymentMethods(): Observable<CashPaymentMethod[]> {
    return this.http.get<unknown>(this.methodsEndpoint).pipe(
      map((response) => adaptPaymentMethodsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los métodos de pago.')),
    );
  }

  createPaymentMethod(payload: CreateCashPaymentMethodPayload): Observable<CashPaymentMethod> {
    return this.http.post<unknown>(this.methodsEndpoint, paymentMethodToPayload(payload)).pipe(
      map((response) => this.requireMethod(response)),
      catchError((error) => this.fail(error, 'No se pudo agregar el método de pago.')),
    );
  }

  updatePaymentMethod(id: string, changes: Record<string, unknown>): Observable<CashPaymentMethod> {
    return this.http
      .patch<unknown>(`${this.methodsEndpoint}/${encodeURIComponent(id)}`, changes)
      .pipe(
        map((response) => this.requireMethod(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el método de pago.')),
      );
  }

  removePaymentMethod(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.methodsEndpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el método de pago.')));
  }

  listClosures(): Observable<CashClosure[]> {
    return this.http.get<unknown>(this.closuresEndpoint).pipe(
      map((response) => adaptCashClosuresFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los cierres de caja.')),
    );
  }

  createClosure(payload: CreateCashClosurePayload): Observable<CashClosure> {
    return this.http.post<unknown>(this.closuresEndpoint, cashClosureToPayload(payload)).pipe(
      map((response) => this.requireClosure(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el cierre de caja.')),
    );
  }

  getPettyFund(): Observable<PettyCashFund> {
    return this.http.get<unknown>(this.pettyFundEndpoint).pipe(
      map((response) => this.requirePettyFund(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar el fondo de caja chica.')),
    );
  }

  savePettyFund(amount: number, responsible: string): Observable<PettyCashFund> {
    return this.http
      .put<unknown>(this.pettyFundEndpoint, pettyFundToPayload(amount, responsible))
      .pipe(
        map((response) => this.requirePettyFund(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el fondo de caja chica.')),
      );
  }

  listPettyMovements(): Observable<PettyCashMovement[]> {
    return this.http.get<unknown>(this.pettyMovementsEndpoint).pipe(
      map((response) => adaptPettyMovementsFromBackend(response)),
      catchError((error) =>
        this.fail(error, 'No se pudieron cargar los movimientos de caja chica.'),
      ),
    );
  }

  createPettyMovement(payload: CreatePettyCashMovementPayload): Observable<PettyCashMovement> {
    return this.http
      .post<unknown>(this.pettyMovementsEndpoint, pettyMovementToPayload(payload))
      .pipe(
        map((response) => this.requirePettyMovement(response)),
        catchError((error) =>
          this.fail(error, 'No se pudo registrar el movimiento de caja chica.'),
        ),
      );
  }

  listTransfers(): Observable<CashTransfer[]> {
    return this.http.get<unknown>(this.transfersEndpoint).pipe(
      map((response) => adaptCashTransfersFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las transferencias.')),
    );
  }

  createTransfer(payload: CreateCashTransferPayload): Observable<CashTransfer> {
    return this.http.post<unknown>(this.transfersEndpoint, cashTransferToPayload(payload)).pipe(
      map((response) => this.requireTransfer(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar la transferencia.')),
    );
  }

  annulTransfer(id: string): Observable<CashTransfer> {
    return this.http
      .post<unknown>(`${this.transfersEndpoint}/${encodeURIComponent(id)}/anular`, {})
      .pipe(
        map((response) => this.requireTransfer(response)),
        catchError((error) => this.fail(error, 'No se pudo anular la transferencia.')),
      );
  }

  private requireMovement(response: unknown): CashMovement {
    const movement = adaptCashMovementFromBackend(response);
    if (!movement) throw new Error('No se pudo interpretar el movimiento de caja.');
    return movement;
  }

  private requireMethod(response: unknown): CashPaymentMethod {
    const method = adaptPaymentMethodFromBackend(response);
    if (!method) throw new Error('No se pudo interpretar el método de pago.');
    return method;
  }

  private requireClosure(response: unknown): CashClosure {
    const closure = adaptCashClosureFromBackend(response);
    if (!closure) throw new Error('No se pudo interpretar el cierre de caja.');
    return closure;
  }

  private requirePettyFund(response: unknown): PettyCashFund {
    const fund = adaptPettyFundFromBackend(response);
    if (!fund) throw new Error('No se pudo interpretar el fondo de caja chica.');
    return fund;
  }

  private requirePettyMovement(response: unknown): PettyCashMovement {
    const movement = adaptPettyMovementFromBackend(response);
    if (!movement) throw new Error('No se pudo interpretar el movimiento de caja chica.');
    return movement;
  }

  private requireTransfer(response: unknown): CashTransfer {
    const transfer = adaptCashTransferFromBackend(response);
    if (!transfer) throw new Error('No se pudo interpretar la transferencia.');
    return transfer;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
