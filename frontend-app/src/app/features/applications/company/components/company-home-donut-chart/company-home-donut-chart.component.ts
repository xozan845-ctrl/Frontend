import { Component, computed, input } from '@angular/core';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type { HomeDonutArc, HomeDonutSegment } from '../../models/company-home.model';

const DONUT_COLORS = [
  'var(--tienda-color-acento, #0055ff)',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
];

/** Gráfico de dona SVG para participaciones y composición del Inicio. */
@Component({
  selector: 'app-company-home-donut-chart',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-home-donut-chart.component.html',
  styles: `
    .donut-chart {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .donut-layout {
      display: grid;
      grid-template-columns: minmax(8.5rem, 10rem) minmax(0, 1fr);
      align-items: center;
      gap: 1rem;
    }
    .donut-wrap {
      position: relative;
      inline-size: 100%;
      aspect-ratio: 1;
      margin-inline: auto;
      max-inline-size: 10rem;
    }
    .donut-wrap svg {
      inline-size: 100%;
      block-size: 100%;
      rotate: -90deg;
    }
    .donut-track {
      fill: none;
      stroke: var(--glass-border-subtle, rgba(148, 163, 184, 0.25));
      stroke-width: 5;
    }
    .donut-segment {
      fill: none;
      stroke-width: 5;
      transition: stroke-dasharray 0.3s ease;
    }
    .donut-center {
      position: absolute;
      inset: 0;
      display: grid;
      place-content: center;
      gap: 0.1rem;
      text-align: center;
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--glass-text-secondary, #64748b);
    }
    .donut-center strong {
      font-family: var(--font-heading, inherit);
      font-size: 0.9rem;
      font-weight: 800;
      letter-spacing: 0;
      color: var(--glass-text-primary, #0f172a);
      font-variant-numeric: tabular-nums;
    }
    .donut-empty {
      font-size: 0.75rem;
      color: var(--glass-text-secondary, #64748b);
      text-align: center;
    }
    .donut-legend {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .legend-row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.75rem;
    }
    .legend-dot {
      inline-size: 0.55rem;
      block-size: 0.55rem;
      border-radius: 50%;
      background: currentColor;
    }
    .legend-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
      color: var(--glass-text-primary, #0f172a);
    }
    .legend-value {
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: var(--glass-text-primary, #0f172a);
    }
    .legend-share {
      grid-column: 2 / -1;
      margin-block-start: -0.3rem;
      font-size: 0.625rem;
      color: var(--glass-text-secondary, #64748b);
    }
    :host-context(.dark) .donut-center strong,
    :host-context(.dark) .legend-label,
    :host-context(.dark) .legend-value {
      color: #f1f5f9;
    }
    :host-context(.dark) .donut-center,
    :host-context(.dark) .legend-share,
    :host-context(.dark) .donut-empty {
      color: #94a3b8;
    }
    @media (max-width: 480px) {
      .donut-layout {
        grid-template-columns: 1fr;
      }
      .donut-wrap {
        max-inline-size: 9rem;
      }
    }
  `,
})
export default class CompanyHomeDonutChartComponent {
  readonly segments = input.required<readonly HomeDonutSegment[]>();
  readonly emptyLabel = input('Sin datos para mostrar');
  readonly money = input(true);

  protected readonly total = computed(() =>
    this.segments().reduce((sum, segment) => sum + Math.max(0, segment.value), 0),
  );

  protected readonly arcs = computed<readonly HomeDonutArc[]>(() => {
    const total = this.total();
    let offset = 0;
    return this.segments().map((segment, index) => {
      const value = Math.max(0, segment.value);
      const share = total > 0 ? (value / total) * 100 : 0;
      const arc: HomeDonutArc = {
        ...segment,
        color: DONUT_COLORS[index % DONUT_COLORS.length],
        dasharray: `${share.toFixed(2)} ${(100 - share).toFixed(2)}`,
        dashoffset: `${(-offset).toFixed(2)}`,
        displayShare: Math.round(share * 10) / 10,
      };
      offset += share;
      return arc;
    });
  });

  protected readonly ariaLabel = computed(() => {
    if (this.segments().length === 0) return this.emptyLabel();
    const detail = this.segments()
      .map((segment) => `${segment.label}: ${segment.value} (${segment.share}%)`)
      .join(', ');
    return `Distribución: ${detail}`;
  });
}
