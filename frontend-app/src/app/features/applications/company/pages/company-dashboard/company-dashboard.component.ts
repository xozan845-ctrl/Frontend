import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NavigationStore } from '@domains/navigation/public-api';
import { AuthStore } from '../../../auth/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';

/**
 * Inicio del workspace de empresa: un lanzador de módulos filtrado por la
 * sesión y el manifiesto. Para el empresario resume la empresa; para el
 * personal muestra solo las acciones que su rol tiene asignadas.
 */
@Component({
  selector: 'app-company-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './company-dashboard.component.html',
})
export default class CompanyDashboardComponent {
  private readonly auth = inject(AuthStore);
  private readonly navigation = inject(NavigationStore);
  private readonly businessContext = inject(BusinessContextStore);
  private readonly seoService = injectSeoPage(
    'Inicio — Empresa',
    'Panel de inicio del workspace de empresa y sus negocios.',
  );

  readonly user = this.auth.user;
  readonly isOwner = computed(() => this.auth.isCompanyOwner());
  readonly needsCompany = computed(() => this.isOwner() && !this.auth.user()?.tenantId);
  readonly businessName = this.businessContext.activeBusinessName;
  readonly groups = this.navigation.companyDashboardGroups;
}
