import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import { CLIENTS_REPOSITORY } from '@domains/clients/public-api';
import { COMPANY_PORTAL_REPOSITORY } from '@domains/company-sales/public-api';
import { BILLING_REPOSITORY } from '../../repositories/billing.repository';
import type { BillingMutationResult, CreateInvoicePayload } from '../../models/billing.model';
import type { BillingState } from './billing.state';

const initialState: BillingState = {
  invoices: [],
  clients: [],
  products: [],
  loading: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Facturación de empresa contra `/finanzas/comprobantes` (ADR-23). */
export const BillingStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    sortedInvoices: computed(() =>
      [...store.invoices()].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)),
    ),
    recentInvoices: computed(() =>
      [...store.invoices()].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).slice(0, 3),
    ),
    hasInvoices: computed(() => store.invoices().length > 0),
    categories: computed(() => {
      const values = new Set(store.products().map((product) => product.category));
      return [...values].sort((a, b) => a.localeCompare(b, 'es'));
    }),
    activeClients: computed(() => store.clients()),
    activeProducts: computed(() => store.products().filter((product) => product.inStock)),
  })),
  withMethods(
    (
      store,
      billingRepo = inject(BILLING_REPOSITORY),
      clientsRepo = inject(CLIENTS_REPOSITORY),
      catalogRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      portalRepo = inject(COMPANY_PORTAL_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const [invoices, clients, page] = await Promise.all([
            firstValueFrom(billingRepo.listInvoices()),
            firstValueFrom(clientsRepo.listClients()),
            firstValueFrom(catalogRepo.list({ limit: 100, status: 'disponible' })),
          ]);
          patchState(store, {
            invoices,
            clients: clients.map((client) => ({
              id: client.id,
              name: client.name,
              code: client.buyerId ?? client.id.slice(0, 8),
              phone: client.phone,
              email: client.email,
            })),
            products: page.items.map((product) => ({
              id: product.id,
              name: product.name,
              sku: product.sku,
              category: product.category,
              price: product.basePrice,
              inStock: product.stock > 0,
            })),
            loading: false,
            error: null,
          });
        } catch (error) {
          const message = describeError(error, 'No se pudo cargar la facturación.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      invoiceById(id: string) {
        return store.invoices().find((invoice) => invoice.id === id) ?? null;
      },

      filterClients(query: string) {
        const term = normalize(query);
        if (!term) return store.clients();
        return store
          .clients()
          .filter((client) =>
            [client.name, client.code, client.phone].some((value) =>
              normalize(value).includes(term),
            ),
          );
      },

      filterProducts(query: string, category: string | null) {
        const term = normalize(query);
        return store.products().filter((product) => {
          const matchesCategory = !category || product.category === category;
          const matchesTerm =
            !term ||
            normalize(product.name).includes(term) ||
            normalize(product.sku).includes(term);
          return matchesCategory && matchesTerm;
        });
      },

      async emitInvoice(payload: CreateInvoicePayload): Promise<BillingMutationResult> {
        if (!payload.client) {
          return { ok: false, message: 'Selecciona un cliente para emitir la factura.' };
        }
        if (payload.lines.length === 0) {
          return { ok: false, message: 'Agrega al menos un producto para emitir la factura.' };
        }
        try {
          const order = await firstValueFrom(
            portalRepo.createSale({
              items: payload.lines.map((line) => ({
                itemId: line.productId,
                quantity: line.quantity,
              })),
              clientPartId: null,
              paymentMethod: 'efectivo',
              discountPercent: payload.discountPercent,
              notes: '',
              date: new Date().toISOString().slice(0, 10),
            }),
          );
          const invoice = await firstValueFrom(
            billingRepo.emitInvoice({
              tipo: 'factura',
              orderId: String(order.id),
              clientPartId: null,
              businessName: payload.client.name,
              ruc: '',
            }),
          );
          patchState(store, { invoices: [invoice, ...store.invoices()], error: null });
          notificationService.showSuccess(`Factura ${invoice.number} emitida.`);
          return { ok: true, invoice };
        } catch (error) {
          const message = describeError(error, 'No se pudo emitir la factura.');
          notificationService.showError(message);
          return { ok: false, message };
        }
      },

      /** Descarga el PDF de un comprobante (requiere capacidad electrónica). */
      async downloadPdf(invoiceId: string): Promise<Blob | null> {
        try {
          return await firstValueFrom(billingRepo.downloadPdf(invoiceId));
        } catch (error) {
          notificationService.showError(
            (error as Error)?.message || 'No se pudo descargar el PDF del comprobante.',
          );
          return null;
        }
      },
    }),
  ),
);
