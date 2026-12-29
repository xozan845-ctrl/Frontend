import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { AuthStore } from '../../../auth/public-api';
import { Shipment, ShipmentProvider, shipmentStatusLabel } from '../../models/envio.model';
import { EnviosStore } from '../../state/envios/envios.store';

const TARGET_STATES = [
  { value: 'enviada', label: 'Enviada' },
  { value: 'entregada', label: 'Entregada' },
  { value: 'cancelada', label: 'Cancelada' },
] as const;

/** Envíos de logística (ADR-37): admin global o empresario de la empresa. */
@Component({
  selector: 'app-envios-page',
  standalone: true,
  imports: [DatePipe, AppCurrencyPipe, SkeletonLoaderComponent],
  templateUrl: './envios.component.html',
})
export default class EnviosComponent {
  readonly envios = inject(EnviosStore);
  readonly authStore = inject(AuthStore);
  private readonly seoService = injectSeoPage(
    'Envíos — Logística',
    'Consulta las guías de despacho, asigna flota y avanza su estado.',
  );

  readonly statusLabel = shipmentStatusLabel;
  readonly targetStates = TARGET_STATES;
  readonly statusFilter = this.envios.statusFilter;
  readonly filteredShipments = this.envios.filteredShipments;
  readonly providerDrafts = signal<Partial<Record<string, ShipmentProvider>>>({});
  readonly statusDrafts = signal<Partial<Record<string, string>>>({});

  readonly isAdmin = this.authStore.canManagePlatform;
  readonly isEmpresario = this.authStore.canManageCompany;

  private readonly loadShipments = this.envios.load();

  canAssign(shipment: Shipment): boolean {
    // Solo un envío híbrido sin proveedor fijo acepta asignación; una vez fijado
    // el backend responde ASIGNACION_FIJA.
    return this.isEmpresario() && !shipment.providerType && shipment.logisticsMode === 'hibrida';
  }

  canAdvance(shipment: Shipment): boolean {
    if (shipment.status === 'entregada' || shipment.status === 'cancelada') return false;
    // El backend solo mueve guías ya asignadas a una flota con tenant.
    if (!shipment.providerTenantId) return false;
    if (this.isAdmin()) return true;
    return this.isEmpresario() && shipment.providerTenantId === this.authStore.user()?.tenantId;
  }

  providerFor(shipment: Shipment): ShipmentProvider {
    return this.providerDrafts()[shipment.id] ?? shipment.providerType ?? 'plataforma';
  }

  onProviderChange(shipment: Shipment, event: Event): void {
    const value = (event.target as HTMLSelectElement).value as ShipmentProvider;
    this.providerDrafts.update((drafts) => ({ ...drafts, [shipment.id]: value }));
  }

  assign(shipment: Shipment): void {
    this.envios.assignProvider({ id: shipment.id, provider: this.providerFor(shipment) });
  }

  statusFor(shipment: Shipment): string {
    const draft = this.statusDrafts()[shipment.id];
    if (draft) return draft;
    if (shipment.status === 'en_preparacion') return 'enviada';
    if (shipment.status === 'enviada') return 'entregada';
    return 'cancelada';
  }

  onStatusChange(shipment: Shipment, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusDrafts.update((drafts) => ({ ...drafts, [shipment.id]: value }));
  }

  advance(shipment: Shipment): void {
    this.envios.advanceStatus({ id: shipment.id, status: this.statusFor(shipment) });
  }

  onStatusFilterChange(event: Event): void {
    this.envios.setStatusFilter((event.target as HTMLSelectElement).value);
    this.envios.load();
  }

  onCompanyFilterChange(event: Event): void {
    this.envios.setCompanyFilter((event.target as HTMLInputElement).value);
    this.envios.load();
  }

  onBusinessFilterChange(event: Event): void {
    this.envios.setBusinessFilter((event.target as HTMLInputElement).value);
    this.envios.load();
  }

  onPageSizeChange(event: Event): void {
    this.envios.setPageSize(Number((event.target as HTMLSelectElement).value) || 20);
    this.envios.load();
  }

  loadMore(): void {
    this.envios.loadMore();
  }
}
