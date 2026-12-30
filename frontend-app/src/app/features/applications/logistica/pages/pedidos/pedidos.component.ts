import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { PEDIDO_STATUSES, Pedido, pedidoStatusLabel } from '../../models/pedido.model';
import { PedidosStore } from '../../state/pedidos/pedidos.store';

/** Pedidos en ruta de logística de campo (ADR-99). */
@Component({
  selector: 'app-pedidos-page',
  standalone: true,
  imports: [DatePipe, SkeletonLoaderComponent],
  templateUrl: './pedidos.component.html',
})
export default class PedidosComponent {
  readonly pedidos = inject(PedidosStore);
  private readonly seoService = injectSeoPage(
    'Pedidos en ruta — Logística',
    'Consulta y actualiza el estado de los pedidos de entrega en ruta.',
  );

  readonly statuses = PEDIDO_STATUSES;
  readonly statusLabel = pedidoStatusLabel;
  readonly statusDrafts = signal<Partial<Record<string, string>>>({});
  readonly reasonDrafts = signal<Partial<Record<string, string>>>({});

  private readonly loadPedidos = this.pedidos.load();

  selectPedido(pedido: Pedido): void {
    this.pedidos.selectPedido(pedido.id);
  }

  onStatusFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pedidos.setStatusFilter(value || null);
  }

  statusFor(pedido: Pedido): string {
    return this.statusDrafts()[pedido.id] ?? pedido.status;
  }

  reasonFor(pedido: Pedido): string {
    return this.reasonDrafts()[pedido.id] ?? '';
  }

  onStatusChange(pedido: Pedido, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusDrafts.update((drafts) => ({ ...drafts, [pedido.id]: value }));
  }

  onReasonInput(pedido: Pedido, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.reasonDrafts.update((drafts) => ({ ...drafts, [pedido.id]: value }));
  }

  saveStatus(pedido: Pedido): void {
    const status = this.statusFor(pedido);
    if (status === pedido.status) return;
    this.pedidos.changeStatus({
      id: pedido.id,
      status,
      reason: this.reasonFor(pedido).trim() || undefined,
    });
    this.statusDrafts.update((drafts) => {
      const next = { ...drafts };
      delete next[pedido.id];
      return next;
    });
    this.reasonDrafts.update((drafts) => {
      const next = { ...drafts };
      delete next[pedido.id];
      return next;
    });
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-widest uppercase ';
    if (status === 'entregado') {
      return `${base}bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300`;
    }
    if (status === 'en_camino' || status === 'asignado') {
      return `${base}bg-accent-100 text-accent-800 dark:bg-accent-900/30 dark:text-accent-300`;
    }
    if (status === 'fallido' || status === 'cancelado') {
      return `${base}bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300`;
    }
    return `${base}bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300`;
  }
}
