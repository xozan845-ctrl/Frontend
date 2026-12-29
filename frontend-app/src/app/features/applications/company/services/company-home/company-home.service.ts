import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { FINANCE_REPOSITORY } from '@domains/finance/public-api';
import { BANKS_REPOSITORY } from '@domains/banks/public-api';
import { EXPENSES_REPOSITORY } from '@domains/expenses/public-api';
import { PURCHASES_REPOSITORY } from '@domains/purchases/public-api';
import { PAYABLES_REPOSITORY } from '@domains/payables/public-api';
import {
  adaptHomeCommercialFromBackend,
  adaptHomeInventoryFromBackend,
  adaptHomeLogisticsFromBackend,
  adaptHomeOrdersFromBackend,
  adaptHomeTeamFromBackend,
  buildHomeFinanceData,
  homePeriodRange,
} from '../../adapters/company-home/company-home.adapter';
import type {
  HomeCommercialData,
  HomeFinanceData,
  HomeInventoryData,
  HomeLogisticsData,
  HomeOrdersData,
  HomePeriod,
  HomeTeamData,
} from '../../models/company-home.model';
import type { CompanyHomeRepository } from '../../repositories/company-home.repository';

/** Adaptador HTTP del resumen de inicio de empresa (secciones independientes). */
@Injectable()
export class CompanyHomeService implements CompanyHomeRepository {
  private readonly http = inject(HttpClient);
  private readonly finance = inject(FINANCE_REPOSITORY);
  private readonly banks = inject(BANKS_REPOSITORY);
  private readonly expenses = inject(EXPENSES_REPOSITORY);
  private readonly purchases = inject(PURCHASES_REPOSITORY);
  private readonly payables = inject(PAYABLES_REPOSITORY);
  private readonly endpoints = environment.apiConfig.endpoints;
  private readonly base = environment.apiUrl;

  getCommercial(period: HomePeriod): Observable<HomeCommercialData> {
    const range = homePeriodRange(period);
    return this.http
      .get<unknown>(`${this.base}${this.endpoints.analyticsCompany}/inicio`, { params: range })
      .pipe(
        map((response) => adaptHomeCommercialFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar el resumen comercial.')),
      );
  }

  getOrders(period: HomePeriod): Observable<HomeOrdersData> {
    const range = homePeriodRange(period);
    return this.http
      .get<unknown>(`${this.base}${this.endpoints.orders}/empresa/resumen`, {
        params: { ...range, formato: 'inicio' },
      })
      .pipe(
        map((response) => adaptHomeOrdersFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar el resumen de pedidos.')),
      );
  }

  getFinance(): Observable<HomeFinanceData> {
    return forkJoin({
      movements: this.finance.listCashMovements(),
      accounts: this.banks.listAccounts(),
      expenses: this.expenses.listExpenses(),
      purchases: this.purchases.listPurchases(),
      payables: this.payables.listPayables(),
    }).pipe(
      map((sources) => buildHomeFinanceData(sources)),
      catchError((error) => this.fail(error, 'No se pudo cargar el resumen financiero.')),
    );
  }

  getInventory(): Observable<HomeInventoryData> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.inventory}`).pipe(
      map((response) => adaptHomeInventoryFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar el inventario.')),
    );
  }

  getLogistics(): Observable<HomeLogisticsData> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.companyShipments}`).pipe(
      map((response) => adaptHomeLogisticsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar la logística.')),
    );
  }

  getTeam(): Observable<HomeTeamData> {
    return forkJoin({
      stores: this.http
        .get<unknown>(`${this.base}${this.endpoints.companyStores}`)
        .pipe(catchError((error) => this.fail(error, 'No se pudieron cargar las tiendas.'))),
      settlements: this.http
        .get<unknown>(`${this.base}${this.endpoints.companySettlements}`)
        .pipe(catchError((error) => this.fail(error, 'No se pudieron cargar las liquidaciones.'))),
    }).pipe(
      map(({ stores, settlements }) => adaptHomeTeamFromBackend(stores, settlements)),
      catchError((error) => this.fail(error, 'No se pudo cargar el resumen del equipo.')),
    );
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
