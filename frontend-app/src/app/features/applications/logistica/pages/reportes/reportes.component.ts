import { Component, inject } from '@angular/core';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { ReportesStore } from '../../state/reportes/reportes.store';

const TONE_CLASSES: Record<string, string> = {
  amber: 'bg-amber-500',
  blue: 'bg-accent-600',
  green: 'bg-emerald-500',
  red: 'bg-red-500',
};

/** Reportes de logística con datos reales del backend (ADR-101). */
@Component({
  selector: 'app-reportes-page',
  standalone: true,
  imports: [AppCurrencyPipe, SkeletonLoaderComponent],
  templateUrl: './reportes.component.html',
})
export default class ReportesComponent {
  readonly reportes = inject(ReportesStore);
  private readonly seoService = injectSeoPage(
    'Reportes — Logística',
    'Resumen de envíos por estado y montos consolidados de logística.',
  );

  readonly toneClasses = TONE_CLASSES;

  private readonly loadReport = this.reportes.load();
}
