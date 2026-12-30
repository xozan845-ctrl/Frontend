import { Component, computed, input } from '@angular/core';
import { formatCurrency } from '@core/config/currency.config';
import type { HomeChartCoordinate, HomeChartPoint } from '../../models/company-home.model';

/** Gráfico SVG de línea/área con extensión punteada para proyecciones. */
@Component({
  selector: 'app-company-home-line-chart',
  standalone: true,
  templateUrl: './company-home-line-chart.component.html',
  styles: `
    .chart-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      align-items: center;
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--glass-text-secondary, #64748b);
    }
    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .legend-line {
      display: inline-block;
      inline-size: 1.25rem;
      block-size: 0;
      border-block-start: 2px solid var(--tienda-color-acento, #0055ff);
    }
    .legend-line-projected {
      border-block-start-style: dashed;
      border-block-start-color: #f59e0b;
    }
    .chart-area {
      fill: color-mix(in srgb, var(--tienda-color-acento, #0055ff) 10%, transparent);
    }
    .chart-line {
      stroke: var(--tienda-color-acento, #0055ff);
    }
    .chart-dot {
      fill: var(--tienda-color-acento, #0055ff);
    }
    .chart-line-projected {
      stroke: #f59e0b;
    }
    .chart-dot-projected {
      fill: #f59e0b;
    }
    .chart-grid,
    .chart-axis {
      stroke: var(--glass-border-subtle, rgba(148, 163, 184, 0.28));
    }
    .chart-divider {
      stroke: #f59e0b;
      stroke-dasharray: 2 2;
      opacity: 0.55;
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
    :host-context(.dark) .chart-line-projected {
      stroke: #fbbf24;
    }
    :host-context(.dark) .chart-dot-projected {
      fill: #fbbf24;
    }
    :host-context(.dark) .legend-line-projected {
      border-block-start-color: #fbbf24;
    }
    :host-context(.dark) .legend-line {
      border-block-start-color: var(--tienda-color-acento, #60a5fa);
    }
  `,
})
export default class CompanyHomeLineChartComponent {
  readonly points = input.required<readonly HomeChartPoint[]>();
  readonly projected = input<readonly HomeChartPoint[]>([]);
  readonly emptyLabel = input('Sin datos en el periodo');

  protected readonly geometry = computed(() => {
    const actual = this.points();
    const future = this.projected();
    const total = actual.length + future.length;
    const max = Math.max(1, ...[...actual, ...future].map((point) => point.value));
    const toCoordinate = (value: number, index: number): HomeChartCoordinate => ({
      x: total <= 1 ? 50 : (index / (total - 1)) * 100,
      y: 36 - (Math.min(value, max) / max) * 32,
    });
    const toPolyline = (items: readonly HomeChartCoordinate[]): string =>
      items.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ');
    const actualCoordinates = actual.map((point, index) => toCoordinate(point.value, index));
    const projectedCoordinates = future.map((point, index) =>
      toCoordinate(point.value, actual.length + index),
    );
    const line = toPolyline(actualCoordinates);
    const lastActual = actualCoordinates[actualCoordinates.length - 1];
    const area = actualCoordinates.length > 0 ? `0,40 ${line} ${lastActual.x.toFixed(2)},40` : '';
    const projectedLine =
      actualCoordinates.length > 0 && projectedCoordinates.length > 0
        ? toPolyline([lastActual, ...projectedCoordinates])
        : toPolyline(projectedCoordinates);
    const labels = [...actual, ...future].map((point) => point.label);
    return {
      line,
      area,
      projectedLine,
      actualCoordinates,
      projectedCoordinates,
      hasProjection: future.length > 0,
      splitX: lastActual?.x ?? null,
      max: Math.max(0, ...actual.map((point) => point.value)),
      firstLabel: labels[0] ?? '',
      middleLabel: labels.length > 2 ? labels[Math.floor(labels.length / 2)] : '',
      lastLabel: labels.length > 1 ? labels[labels.length - 1] : '',
      hasMiddle: labels.length > 2,
      hasLast: labels.length > 1,
    };
  });

  protected readonly ariaLabel = computed(() => {
    const rows = this.points();
    const future = this.projected();
    if (rows.length === 0 && future.length === 0) return this.emptyLabel();
    const actualDetail = rows.map((row) => `${row.label}: ${formatCurrency(row.value)}`).join(', ');
    const projectedDetail = future
      .map((row) => `${row.label}: ${formatCurrency(row.value)}`)
      .join(', ');
    if (future.length === 0) return `Serie real del periodo: ${actualDetail}`;
    return `Serie real del periodo: ${actualDetail}. Proyección estimada: ${projectedDetail}`;
  });
}
