import { Component, effect, inject, signal } from '@angular/core';
import { LoyaltyRedemptionStore } from '../../state/loyalty-redemption/loyalty-redemption.store';

/** Canje de una recompensa por los puntos de una tarjeta. */
@Component({
  selector: 'app-loyalty-redemption',
  standalone: true,
  templateUrl: './loyalty-redemption.component.html',
})
export default class LoyaltyRedemptionComponent {
  readonly store = inject(LoyaltyRedemptionStore);
  readonly cardId = signal('');
  readonly rewardId = signal('');
  readonly quantity = signal(1);

  private readonly loadData = effect(() => {
    void this.store.load();
  });

  onCard(event: Event): void {
    this.cardId.set((event.target as HTMLSelectElement).value);
  }

  onReward(event: Event): void {
    this.rewardId.set((event.target as HTMLSelectElement).value);
  }

  onQuantity(event: Event): void {
    this.quantity.set(Math.max(1, Number((event.target as HTMLInputElement).value) || 1));
  }

  async submit(): Promise<void> {
    if (!this.cardId() || !this.rewardId()) return;
    await this.store.redeem(this.cardId(), this.rewardId(), this.quantity());
  }
}
