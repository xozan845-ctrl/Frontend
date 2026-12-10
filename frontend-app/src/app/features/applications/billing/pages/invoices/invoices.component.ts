import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { InvoiceFiltersChipsComponent } from '../../components/invoice-filters-chips/invoice-filters-chips.component';
import { InvoiceListTableComponent } from '../../components/invoice-list-table/invoice-list-table.component';
import { INVOICE_STATUSES } from '../../constants/billing.constants';
import { InvoiceStatus } from '../../models/billing.model';
import { BillingStore } from '../../state/billing/billing.store';

/**
 * Página "Facturas" (ADR-23): listado con filtro por estado en chips y acceso
 * al detalle. En esta fase los datos son de presentación; el filtro y los
 * conteos se derivan en la página con `computed` (`R-ST-3`).
 */
@Component({
  selector: 'app-billing-invoices',
  standalone: true,
  imports: [RouterLink, InvoiceFiltersChipsComponent, InvoiceListTableComponent],
  templateUrl: './invoices.component.html',
})
export default class InvoicesComponent {
  private readonly seoService = injectSeoPage(
    'Facturas — Facturación',
    'Consulta todas las facturas de tu tienda, filtra por estado y abre el comprobante de cada una.',
  );

  private readonly billing = inject(BillingStore);
  private readonly capabilities = inject(CapabilitiesStore);

  readonly canConfigureFiscal = computed(
    () =>
      this.capabilities.ready() && this.capabilities.hasFeature('finanzas.facturacion_electronica'),
  );

  readonly statuses = INVOICE_STATUSES;
  readonly statusFilter = signal<InvoiceStatus | null>(null);
  readonly invoices = this.billing.sortedInvoices;
  readonly loading = this.billing.loading;
  readonly error = this.billing.error;

  private readonly loadInvoices = this.billing.load();

  readonly counts = computed<Record<InvoiceStatus, number>>(() => {
    const counts: Record<InvoiceStatus, number> = {
      borrador: 0,
      emitida: 0,
      pagada: 0,
      anulada: 0,
    };
    for (const invoice of this.invoices()) {
      counts[invoice.status] += 1;
    }
    return counts;
  });

  readonly filteredInvoices = computed(() => {
    const filter = this.statusFilter();
    return filter
      ? this.invoices().filter((invoice) => invoice.status === filter)
      : this.invoices();
  });

  readonly emptyTitle = computed(() =>
    this.statusFilter() ? 'Sin facturas con este estado' : 'Aún no hay facturas',
  );

  readonly emptyTitleWithError = computed(() =>
    this.error() ? 'No se pudieron cargar las facturas' : this.emptyTitle(),
  );
  readonly emptySubtitle = computed(() =>
    this.error()
      ? (this.error() ?? '')
      : this.statusFilter()
        ? 'Prueba con otro filtro o crea una factura nueva.'
        : 'Las facturas que emitas aparecerán aquí.',
  );

  setFilter(status: InvoiceStatus | null): void {
    this.statusFilter.set(status);
  }
}
