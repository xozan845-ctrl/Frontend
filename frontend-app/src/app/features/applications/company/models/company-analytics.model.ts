export interface AnalyticsTotals {
  orders: number;
  uniqueClients: number;
  sales: number;
  commissions: number;
  margin: number;
  averageTicket: number;
}

export interface AnalyticsBusiness {
  id: string;
  name: string;
  orders: number;
  uniqueClients: number;
  sales: number;
  commissions: number;
  margin: number;
  averageTicket: number;
}

export interface AnalyticsEvolution {
  period: string;
  orders: number;
  sales: number;
}

export interface CompanySettlement {
  id: string;
  businessId: string;
  periodStart: string;
  periodEnd: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface BusinessReport {
  businessId: string;
  businessName: string;
  orders: number;
  sales: number;
  commissions: number;
  entrepreneur: number;
}

export interface BusinessAnalytics {
  totals: AnalyticsTotals;
  businesses: readonly AnalyticsBusiness[];
  evolution: readonly AnalyticsEvolution[];
}

export interface CohortRetention {
  firstMonth: number;
  cohorts: number;
}
