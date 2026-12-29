import { Component, inject } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { CompanyAnalyticsStore } from '../../state/company-analytics/company-analytics.store';

/** Analítica, liquidaciones y reportes por negocio (ADR-23/6). */
@Component({
  selector: 'app-company-analytics',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-analytics.component.html',
})
export default class CompanyAnalyticsComponent {
  readonly store = inject(CompanyAnalyticsStore);

  private readonly seo = injectSeoPage(
    'Estadísticas — Empresa',
    'Analítica de ventas, retención, liquidaciones y reportes por negocio.',
  );

  private readonly load = this.store.load();

  refresh(): void {
    void this.store.load();
  }
}
