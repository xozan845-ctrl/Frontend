import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { injectSeoCleanup } from '@core/services/seo/seo.service';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { InvoiceLinesTableComponent } from '../../components/invoice-lines-table/invoice-lines-table.component';
import { InvoiceStatusBadgeComponent } from '../../components/invoice-status-badge/invoice-status-badge.component';
import { InvoiceTotalsPanelComponent } from '../../components/invoice-totals-panel/invoice-totals-panel.component';
import { BILLING_STORE_NAME, billingWorkspaceBaseRoute } from '../../constants/billing.constants';
import { BillingStore } from '../../state/billing/billing.store';

/**
 * Página "Detalle de factura" (`facturas/:id`, ADR-23): comprobante con datos
 * de la tienda y del cliente, líneas, totales y estado. Preparada para
 * impresión (`@media print`) y con el id enlazado por `withComponentInputBinding`.
 */
@Component({
  selector: 'app-billing-invoice-detail',
  standalone: true,
  imports: [
    RouterLink,
    AppDatePipe,
    EmptyStateComponent,
    InvoiceLinesTableComponent,
    InvoiceStatusBadgeComponent,
    InvoiceTotalsPanelComponent,
  ],
  templateUrl: './invoice-detail.component.html',
})
export default class InvoiceDetailComponent {
  /** Parámetro de ruta (`facturas/:id`) enlazado con `withComponentInputBinding`. */
  readonly id = input.required<string>();

  private readonly seoService = injectSeoCleanup();
  readonly billing = inject(BillingStore);
  private readonly router = inject(Router);
  readonly invoicesRoute = `${billingWorkspaceBaseRoute(this.router.url)}/facturas`;
  private readonly capabilities = inject(CapabilitiesStore);
  readonly downloading = signal(false);
  readonly canDownloadPdf = computed(
    () =>
      this.capabilities.ready() && this.capabilities.hasFeature('finanzas.facturacion_electronica'),
  );

  readonly storeName = BILLING_STORE_NAME;
  readonly loading = this.billing.loading;

  private readonly loadInvoices = this.billing.load();

  /** SEO inicial y dinámico de la factura (`R-AR-15`, `R-UX-6`). */
  private readonly syncInvoiceSeo = effect(() => {
    const invoice = this.billing.invoiceById(this.id());
    if (invoice) {
      this.seoService.setPage(
        `Factura ${invoice.number} — Facturación`,
        `Comprobante de la factura ${invoice.number} de ${invoice.clientName}.`,
      );
    } else {
      this.seoService.setPage(
        'Detalle de factura — Facturación',
        'Revisa el comprobante, las líneas y los totales de una factura.',
      );
    }
  });

  print(): void {
    window.print();
  }

  async downloadPdf(): Promise<void> {
    if (!this.canDownloadPdf() || this.downloading()) return;
    this.downloading.set(true);
    const blob = await this.billing.downloadPdf(this.id());
    this.downloading.set(false);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `comprobante-${this.id()}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
