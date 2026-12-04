import { Component, inject, signal } from '@angular/core';
import { DigitalDeliveriesStore } from '../../state/digital-deliveries/digital-deliveries.store';
import { ResourceValuePipe } from '@shared/pipes/resource-value.pipe';

/** Vista de accesos digitales por orden (fulfillment.digital). */
@Component({
  selector: 'app-digital-deliveries',
  standalone: true,
  imports: [ResourceValuePipe],
  templateUrl: './digital-deliveries.component.html',
})
export default class DigitalDeliveriesComponent {
  readonly store = inject(DigitalDeliveriesStore);
  readonly orderId = signal('');

  onOrderId(event: Event): void {
    this.orderId.set((event.target as HTMLInputElement).value);
  }

  load(): void {
    void this.store.load(this.orderId());
  }
}
