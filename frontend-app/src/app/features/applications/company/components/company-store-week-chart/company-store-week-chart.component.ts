import { Component, computed, input } from '@angular/core';
import { formatCurrency } from '@core/config/currency.config';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import type { StoreWeekSales } from '@domains/company-sales/public-api';

const VIEW_HEIGHT = 40;
const SLOT_WIDTH = 100 / 7;
const BAR_RATIO = 0.7;

/** Gráfico SVG de barras de las ventas de los últimos 7 días (presentacional). */
@Component({
  selector: 'app-company-store-week-chart',
  standalone: true,
  imports: [AppCurrencyPipe],
  templateUrl: './company-store-week-chart.component.html',
})
export default class CompanyStoreWeekChartComponent {
  readonly sales = input.required<StoreWeekSales>();

  protected readonly bars = computed(() => {
    const days = this.sales().days;
    const max = Math.max(0, ...days.map((day) => day.amount));
    return days.map((day, index) => {
      const height = max > 0 ? (day.amount / max) * VIEW_HEIGHT : 0;
      return {
        dayStart: day.dayStart,
        label: day.label,
        amount: day.amount,
        x: index * SLOT_WIDTH + (SLOT_WIDTH * (1 - BAR_RATIO)) / 2,
        width: SLOT_WIDTH * BAR_RATIO,
        y: VIEW_HEIGHT - height,
        height,
      };
    });
  });

  protected readonly countLabel = computed(() => {
    const count = this.sales().count;
    return `${count} ${count === 1 ? 'venta' : 'ventas'}`;
  });

  protected readonly ordersLabel = computed(() => {
    const orders = this.sales().orders;
    return `${orders} ${orders === 1 ? 'pedido' : 'pedidos'}`;
  });

  protected readonly ariaLabel = computed(() => {
    const detail = this.sales()
      .days.map((day) => `${day.label} ${formatCurrency(day.amount)}`)
      .join(', ');
    return `Ventas de los últimos 7 días: ${formatCurrency(this.sales().total)} en ${this.countLabel()}, ${this.ordersLabel()}, ticket promedio ${formatCurrency(this.sales().averageTicket)} (${detail})`;
  });
}
