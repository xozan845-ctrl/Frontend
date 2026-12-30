import { Component, computed, input } from '@angular/core';

/** Medidor radial SVG para porcentajes de cumplimiento del Inicio. */
@Component({
  selector: 'app-company-home-gauge',
  standalone: true,
  templateUrl: './company-home-gauge.component.html',
  styles: `
    .gauge {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      text-align: center;
    }
    .gauge-ring {
      position: relative;
      inline-size: 9rem;
      aspect-ratio: 1;
    }
    .gauge-ring svg {
      inline-size: 100%;
      block-size: 100%;
      rotate: -90deg;
    }
    .gauge-track {
      fill: none;
      stroke: var(--glass-border-subtle, rgba(148, 163, 184, 0.25));
      stroke-width: 5;
    }
    .gauge-value {
      fill: none;
      stroke: #10b981;
      stroke-linecap: round;
      stroke-width: 5;
      transition: stroke-dasharray 0.3s ease;
    }
    .gauge-value.gauge-mid {
      stroke: #f59e0b;
    }
    .gauge-value.gauge-low {
      stroke: #ef4444;
    }
    .gauge-center {
      position: absolute;
      inset: 0;
      display: grid;
      place-content: center;
      gap: 0.15rem;
    }
    .gauge-center strong {
      font-family: var(--font-heading, inherit);
      font-size: 1.55rem;
      font-weight: 800;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--glass-text-primary, #0f172a);
    }
    .gauge-center span,
    .gauge-detail {
      font-size: 0.625rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--glass-text-secondary, #64748b);
    }
    .gauge-detail {
      margin: 0;
      letter-spacing: 0;
      text-transform: none;
      font-size: 0.75rem;
    }
    :host-context(.dark) .gauge-center strong {
      color: #f1f5f9;
    }
    :host-context(.dark) .gauge-center span,
    :host-context(.dark) .gauge-detail {
      color: #94a3b8;
    }
  `,
})
export default class CompanyHomeGaugeComponent {
  readonly percent = input.required<number>();
  readonly detail = input('');

  protected readonly value = computed(() => Math.min(100, Math.max(0, Math.round(this.percent()))));

  protected readonly tone = computed(() => {
    const value = this.value();
    if (value < 50) return 'low';
    if (value < 80) return 'mid';
    return 'high';
  });

  protected readonly ariaLabel = computed(() => {
    const detail = this.detail();
    return `Cumplimiento ${this.value()}%${detail ? `. ${detail}` : ''}`;
  });
}
