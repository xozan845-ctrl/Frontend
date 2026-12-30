import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NavigationStore } from '@domains/navigation/public-api';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import { InitialsPipe } from '@shared/pipes/initials.pipe';
import { AuthStore } from '../../../auth/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyHomeStore } from '../../state/company-home/company-home.store';
import { HOME_PERIOD_OPTIONS } from '../../constants/company-home.constants';
import type { HomePeriod } from '../../models/company-home.model';
import CompanyHomeBarChartComponent from '../../components/company-home-bar-chart/company-home-bar-chart.component';
import CompanyHomeDonutChartComponent from '../../components/company-home-donut-chart/company-home-donut-chart.component';
import CompanyHomeGaugeComponent from '../../components/company-home-gauge/company-home-gauge.component';
import CompanyHomeKpiCardComponent from '../../components/company-home-kpi-card/company-home-kpi-card.component';
import CompanyHomeLineChartComponent from '../../components/company-home-line-chart/company-home-line-chart.component';

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    AppCurrencyPipe,
    AppDatePipe,
    InitialsPipe,
    CompanyHomeKpiCardComponent,
    CompanyHomeLineChartComponent,
    CompanyHomeBarChartComponent,
    CompanyHomeDonutChartComponent,
    CompanyHomeGaugeComponent,
  ],
  templateUrl: './company-dashboard.component.html',
  styleUrl: './company-dashboard.component.css',
})
export default class CompanyDashboardComponent {
  readonly store = inject(CompanyHomeStore);
  private readonly auth = inject(AuthStore);
  private readonly navigation = inject(NavigationStore);
  private readonly businessContext = inject(BusinessContextStore);
  private readonly seoService = injectSeoPage(
    'Inicio — Empresa',
    'Resumen global de los signos vitales de tu empresa: ventas, finanzas, operación, inventario y alertas.',
  );

  readonly today = new Date();
  readonly periods = HOME_PERIOD_OPTIONS;
  readonly userName = computed(() => this.auth.user()?.name?.trim() ?? '');
  readonly isOwner = computed(() => this.auth.isCompanyOwner());
  readonly isDelegated = computed(() => !this.isOwner());
  readonly needsCompany = computed(() => this.isOwner() && !this.auth.user()?.tenantId);
  readonly businessName = this.businessContext.activeBusinessName;
  readonly showBusinessPicker = computed(() => this.businessContext.options().length > 1);
  readonly hasAvailableModules = computed(
    () => this.navigation.companyDashboardGroups().length > 0,
  );
  private readonly load = this.store.load();

  setPeriod(period: HomePeriod): void {
    this.store.setPeriod(period);
  }

  refresh(): void {
    this.store.refresh();
  }
}
