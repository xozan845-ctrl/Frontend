import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptDeclarationFromBackend,
  adaptDeclarationsFromBackend,
  adaptJurisdictionFromBackend,
  adaptJurisdictionsFromBackend,
  adaptRatesFromBackend,
  jurisdictionUpdatePayload,
  ratesToPayload,
} from '../../adapters/company-tax/company-tax.adapter';
import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';
import type { TaxRepository } from '../../repositories/company-tax.repository';

/** Adaptador HTTP de impuestos. */
@Injectable({ providedIn: 'root' })
export class TaxService implements TaxRepository {
  private readonly http = inject(HttpClient);
  private readonly jurisdictionsEndpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.financeJurisdictions}`;
  private readonly declarationsEndpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.financeDeclarations}`;

  listJurisdictions(): Observable<TaxJurisdiction[]> {
    return this.http.get<unknown>(this.jurisdictionsEndpoint).pipe(
      map((response) => adaptJurisdictionsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las jurisdicciones.')),
    );
  }

  updateJurisdiction(
    code: string,
    payload: { name: string; active: boolean; vatRate: number; incomeTaxRate: number },
  ): Observable<TaxJurisdiction> {
    return this.http
      .patch<unknown>(
        `${this.jurisdictionsEndpoint}/${encodeURIComponent(code)}`,
        jurisdictionUpdatePayload(payload),
      )
      .pipe(
        map((response) => this.requireJurisdiction(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la jurisdicción.')),
      );
  }

  listRates(code: string): Observable<TaxRate[]> {
    return this.http
      .get<unknown>(`${this.jurisdictionsEndpoint}/${encodeURIComponent(code)}/tasas`)
      .pipe(
        map((response) => adaptRatesFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudieron cargar las tasas.')),
      );
  }

  saveRates(code: string, rates: readonly TaxRate[]): Observable<TaxRate[]> {
    return this.http
      .put<unknown>(
        `${this.jurisdictionsEndpoint}/${encodeURIComponent(code)}/tasas`,
        ratesToPayload(rates),
      )
      .pipe(
        map((response) => adaptRatesFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudieron guardar las tasas.')),
      );
  }

  listDeclarations(): Observable<TaxDeclaration[]> {
    return this.http.get<unknown>(this.declarationsEndpoint).pipe(
      map((response) => adaptDeclarationsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las declaraciones.')),
    );
  }

  generateDeclarations(): Observable<TaxDeclaration[]> {
    return this.http.post<unknown>(`${this.declarationsEndpoint}/generar`, {}).pipe(
      map((response) => adaptDeclarationsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron generar las declaraciones.')),
    );
  }

  presentDeclaration(id: string): Observable<TaxDeclaration> {
    return this.http
      .post<unknown>(`${this.declarationsEndpoint}/${encodeURIComponent(id)}/presentar`, {})
      .pipe(
        map((response) => this.requireDeclaration(response)),
        catchError((error) => this.fail(error, 'No se pudo presentar la declaración.')),
      );
  }

  payDeclaration(id: string): Observable<TaxDeclaration> {
    return this.http
      .post<unknown>(`${this.declarationsEndpoint}/${encodeURIComponent(id)}/pagar`, {})
      .pipe(
        map((response) => this.requireDeclaration(response)),
        catchError((error) => this.fail(error, 'No se pudo pagar la declaración.')),
      );
  }

  private requireJurisdiction(response: unknown): TaxJurisdiction {
    const jurisdiction = adaptJurisdictionFromBackend(response);
    if (!jurisdiction) throw new Error('No se pudo interpretar la jurisdicción.');
    return jurisdiction;
  }

  private requireDeclaration(response: unknown): TaxDeclaration {
    const declaration = adaptDeclarationFromBackend(response);
    if (!declaration) throw new Error('No se pudo interpretar la declaración.');
    return declaration;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
