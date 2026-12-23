import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NavigationStore } from '@domains/navigation/public-api';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import { InitialsPipe } from '@shared/pipes/initials.pipe';
import { AuthStore } from '../../../auth/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';

@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [RouterLink, AppDatePipe, InitialsPipe],
  templateUrl: './company-dashboard.component.html',
  styleUrl: './company-dashboard.component.css',
})
export default class CompanyDashboardComponent {
  private readonly auth = inject(AuthStore);
  private readonly navigation = inject(NavigationStore);
  private readonly businessContext = inject(BusinessContextStore);
  private readonly seoService = injectSeoPage(
    'Inicio — Empresa',
    'Panel de inicio del workspace de empresa y sus negocios.',
  );

  readonly today = new Date();
  readonly userName = computed(() => this.auth.user()?.name?.trim() ?? '');
  readonly isOwner = computed(() => this.auth.isCompanyOwner());
  readonly needsCompany = computed(() => this.isOwner() && !this.auth.user()?.tenantId);
  readonly businessName = this.businessContext.activeBusinessName;
  readonly showBusinessPicker = computed(() => this.businessContext.options().length > 1);
  readonly hasAvailableModules = computed(
    () => this.navigation.companyDashboardGroups().length > 0,
  );
}
