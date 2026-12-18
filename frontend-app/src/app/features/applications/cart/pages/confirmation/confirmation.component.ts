import { Component, computed, DestroyRef, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval, switchMap, takeWhile } from 'rxjs';
import { ProductStore } from '@domains/storefront/public-api';
import { OrderStore } from '../../state/order/order.store';
import { orderStatusLabel } from '@domains/orders/public-api';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoCleanup } from '@core/services/seo/seo.service';
import type { OrderConfirmationState } from '../../models/order.model';

const CANCELLED_STATUSES = new Set([
  'cancelada',
  'cancelado',
  'rechazada',
  'rejected',
  'cancelled',
]);
const PENDING_STATUSES = new Set(['creada', 'creado', 'pendiente', 'pending', 'procesando']);
const POLL_INTERVAL_MS = 2000;

function confirmationStateOf(status: string | undefined | null): OrderConfirmationState {
  const normalized = (status ?? '').trim().toLowerCase();
  if (CANCELLED_STATUSES.has(normalized)) return 'cancelled';
  if (PENDING_STATUSES.has(normalized)) return 'pending';
  return 'confirmed';
}

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [RouterLink, AppCurrencyPipe],
  templateUrl: './confirmation.component.html',
})
export class ConfirmationComponent {
  private readonly seoService = injectSeoCleanup();
  private readonly productStore = inject(ProductStore);
  private readonly orderStore = inject(OrderStore);
  private readonly destroyRef = inject(DestroyRef);

  /** Orden real devuelta por Core Engine (`POST /orders`). */
  readonly statusLabel = orderStatusLabel;
  readonly order = computed(() => this.orderStore.lastOrder());
  readonly confirmationState = computed(() => confirmationStateOf(this.order()?.status));

  /** Tienda activa (de la URL) para enlaces store-scoped. */
  readonly storeId = computed(() => this.productStore.storeId() ?? '');

  readonly createdAtLabel = computed(() => {
    const createdAt = this.order()?.createdAt;
    if (!createdAt) return '';
    const date = new Date(createdAt);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('es-NI');
  });

  /** La confirmación final es asíncrona (`stock.reservado` → `pagada`). */
  private readonly syncSeo = effect(() => {
    const state = this.confirmationState();
    if (state === 'pending') {
      this.seoService.setPage(
        'Pedido recibido',
        'Tu pedido está pendiente de confirmación de stock y pago.',
      );
    } else if (state === 'cancelled') {
      this.seoService.setPage('Pedido cancelado', 'No se pudo confirmar tu pedido.');
    } else {
      this.seoService.setPage('Pedido confirmado', 'Tu pedido en Quantum Store fue confirmado.');
    }
  });

  /** Consulta el estado de una orden pendiente hasta que se confirme o cancele. */
  private readonly pollPendingOrder = effect((onCleanup) => {
    const order = this.order();
    if (!order || this.confirmationState() !== 'pending') return;
    const id = String(order.id);
    const subscription = interval(POLL_INTERVAL_MS)
      .pipe(
        switchMap(() => this.orderStore.refreshOrder(id)),
        takeWhile((updated) => confirmationStateOf(updated.status) === 'pending', true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ error: () => undefined });
    onCleanup(() => subscription.unsubscribe());
  });
}
export default ConfirmationComponent;
