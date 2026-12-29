import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  HomeCommercialData,
  HomeFinanceData,
  HomeInventoryData,
  HomeLogisticsData,
  HomeOrdersData,
  HomePeriod,
  HomeTeamData,
} from '../models/company-home.model';

export interface CompanyHomeRepository {
  getCommercial(period: HomePeriod): Observable<HomeCommercialData>;
  getOrders(period: HomePeriod): Observable<HomeOrdersData>;
  getFinance(): Observable<HomeFinanceData>;
  getInventory(): Observable<HomeInventoryData>;
  getLogistics(): Observable<HomeLogisticsData>;
  getTeam(): Observable<HomeTeamData>;
}

export const COMPANY_HOME_REPOSITORY = new InjectionToken<CompanyHomeRepository>(
  'CompanyHomeRepository',
);
