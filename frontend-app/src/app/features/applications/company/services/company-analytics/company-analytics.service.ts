import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptBusinessAnalyticsFromBackend,
  adaptBusinessReportsFromBackend,
  adaptRetentionFromBackend,
  adaptSettlementsFromBackend,
} from '../../adapters/company-analytics/company-analytics.adapter';
import type {
  BusinessAnalytics,
  BusinessReport,
  CohortRetention,
  CompanySettlement,
} from '../../models/company-analytics.model';
import type { CompanyAnalyticsRepository } from '../../repositories/company-analytics.repository';

@Injectable({ providedIn: 'root' })
export class CompanyAnalyticsService implements CompanyAnalyticsRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoints = environment.apiConfig.endpoints;
  private readonly base = environment.apiUrl;

  getBusinessAnalytics(): Observable<BusinessAnalytics> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.analyticsCompany}`).pipe(
      map((response) => adaptBusinessAnalyticsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar la analítica.')),
    );
  }

  getRetention(): Observable<CohortRetention> {
    return this.http
      .get<unknown>(`${this.base}${this.endpoints.analyticsCohorts}`, {
        params: { ambito: 'empresa' },
      })
      .pipe(
        map((response) => adaptRetentionFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar la retención.')),
      );
  }

  listSettlements(): Observable<CompanySettlement[]> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.companySettlements}`).pipe(
      map((response) => adaptSettlementsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las liquidaciones.')),
    );
  }

  listBusinessReports(): Observable<BusinessReport[]> {
    return this.http.get<unknown>(`${this.base}${this.endpoints.companyBusinessReports}`).pipe(
      map((response) => adaptBusinessReportsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los reportes por negocio.')),
    );
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
