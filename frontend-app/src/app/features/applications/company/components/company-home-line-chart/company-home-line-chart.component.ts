import { Component, computed, input } from '@angular/core';
import { formatCurrency } from '@core/config/currency.config';
import type { HomeChartPoint } from '../../models/company-home.model';

/** Gráfico SVG de línea/área para series del Inicio (presentacional). */
@Component({
  selector: 'app-company-home-line-chart',
  standalone: true,
  templateUrl: './company-home-line-chart.component.html',
  styles: `
    .chart-area {
      fill: color-mix(in srgb, var(--tienda-color-acento, #3b82f6) 10%, transparent);
    }
    .chart-line {
      stroke: var(--tienda-color-acento, #3b82f6);
    }
    .chart-dot {
      fill: var(--tienda-color-acento, #0055ff);
    }
    :host-context(.dark) .chart-area {
      fill: color-mix(in srgb, var(--tienda-color-acento, #60a5fa) 10%, transparent);
    }
    :host-context(.dark) .chart-line {
      stroke: var(--tienda-color-acento, #60a5fa);
    }
    :host-context(.dark) .chart-dot {
      fill: #93c5fd;
    }
  `,
})
export default class CompanyHomeLineChartComponent {
  readonly points = input.required<readonly HomeChartPoint[]>();
  readonly emptyLabel = input('Sin datos en el periodo');

  protected readonly geometry = computed(() => {
    const values = this.points().map((point) => point.value);
    const max = Math.max(1, ...values);
    const count = values.length;
    const coordinates = values.map((value, index) => {
      const x = count <= 1 ? 50 : (index / (count - 1)) * 100;
      const y = 36 - (value / max) * 32;
      return { x, y };
    });
    const line = coordinates
      .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
      .join(' ');
    const area = coordinates.length > 0 ? `0,40 ${line} 100,40` : '';
    const labels = this.points().map((point) => point.label);
    return {
      line,
      area,
      coordinates,
      max: Math.max(0, ...values),
      firstLabel: labels[0] ?? '',
      middleLabel: labels.length > 2 ? labels[Math.floor(labels.length / 2)] : '',
      lastLabel: labels.length > 1 ? labels[labels.length - 1] : '',
      hasMiddle: labels.length > 2,
      hasLast: labels.length > 1,
    };
  });

  protected readonly ariaLabel = computed(() => {
    const rows = this.points();
    if (rows.length === 0) return this.emptyLabel();
    const detail = rows.map((row) => `${row.label}: ${formatCurrency(row.value)}`).join(', ');
    return `Serie del periodo: ${detail}`;
  });
}
