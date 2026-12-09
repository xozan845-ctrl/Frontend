import type {
  BusinessAnalytics,
  BusinessReport,
  CohortRetention,
  CompanySettlement,
} from '../../models/company-analytics.model';

export interface CompanyAnalyticsState {
  analytics: BusinessAnalytics;
  retention: CohortRetention;
  settlements: CompanySettlement[];
  reports: BusinessReport[];
  loading: boolean;
  error: string | null;
}
