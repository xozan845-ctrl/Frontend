import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  BusinessAnalytics,
  BusinessReport,
  CohortRetention,
  CompanySettlement,
} from '../models/company-analytics.model';

export interface CompanyAnalyticsRepository {
  getBusinessAnalytics(): Observable<BusinessAnalytics>;
  getRetention(): Observable<CohortRetention>;
  listSettlements(): Observable<CompanySettlement[]>;
  listBusinessReports(): Observable<BusinessReport[]>;
}

export const COMPANY_ANALYTICS_REPOSITORY = new InjectionToken<CompanyAnalyticsRepository>(
  'CompanyAnalyticsRepository',
);
