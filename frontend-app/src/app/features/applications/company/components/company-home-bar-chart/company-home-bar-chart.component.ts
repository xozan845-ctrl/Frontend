import { Component, computed, input } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type { HomeChartPoint } from '../../models/company-home.model';

/** Gráfico de barras horizontales presentacional del Inicio. */
@Component({
  selector: 'app-company-home-bar-chart',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-home-bar-chart.component.html',
  styles: `
    .bar-fill {
      background-color: var(--tienda-color-acento, #0055ff);
    }
    :host-context(.dark) .bar-fill {
      background-color: var(--tienda-color-acento, #60a5fa);
    }
  `,
})
export default class CompanyHomeBarChartComponent {
  readonly items = input.required<readonly HomeChartPoint[]>();
  readonly title = input('');
  readonly money = input(true);
  readonly emptyLabel = input('Sin datos');

  protected readonly bars = computed(() => {
    const items = this.items();
    const max = Math.max(1, ...items.map((item) => Math.abs(item.value)));
    return items.map((item) => ({
      ...item,
      percent: Math.min(100, Math.max(0, (Math.abs(item.value) / max) * 100)),
    }));
  });

  protected readonly ariaLabel = computed(() => {
    const rows = this.items();
    if (rows.length === 0) return this.emptyLabel();
    const detail = rows.map((row) => `${row.label}: ${row.value}`).join(', ');
    return `${this.title() || 'Distribución'}: ${detail}`;
  });
}
