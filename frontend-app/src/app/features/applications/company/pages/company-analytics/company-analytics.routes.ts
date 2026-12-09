import { Routes } from '@angular/router';
import { CompanyAnalyticsStore } from '../../state/company-analytics/company-analytics.store';
import { COMPANY_ANALYTICS_REPOSITORY } from '../../repositories/company-analytics.repository';
import { CompanyAnalyticsService } from '../../services/company-analytics/company-analytics.service';

/** Rutas lazy de analítica de empresa. */
export const COMPANY_ANALYTICS_ROUTES: Routes = [
  {
    path: '',
    providers: [
      CompanyAnalyticsStore,
      { provide: COMPANY_ANALYTICS_REPOSITORY, useClass: CompanyAnalyticsService },
    ],
    loadComponent: () => import('./company-analytics.component'),
  },
];
