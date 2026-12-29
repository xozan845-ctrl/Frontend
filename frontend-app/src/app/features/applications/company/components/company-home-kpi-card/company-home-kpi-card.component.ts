import { Component, computed, input } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type { HomeKpi } from '../../models/company-home.model';

const TONE_CLASSES: Record<HomeKpi['tone'], string> = {
  accent: 'text-accent-600 dark:text-accent-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  red: 'text-red-600 dark:text-red-400',
  blue: 'text-blue-600 dark:text-blue-400',
};

/** Tarjeta de KPI presentacional del Inicio (R-SO-8). */
@Component({
  selector: 'app-company-home-kpi-card',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-home-kpi-card.component.html',
})
export default class CompanyHomeKpiCardComponent {
  readonly testId = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  readonly money = input(false);
  readonly hint = input('');
  readonly icon = input('fa-solid fa-chart-line');
  readonly tone = input<HomeKpi['tone']>('accent');

  protected readonly iconClass = computed(
    () =>
      `glass-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[this.tone()]}`,
  );

  protected readonly currencyValue = computed(() => {
    const value = this.value();
    return typeof value === 'number' ? value : Number(value) || 0;
  });
}
