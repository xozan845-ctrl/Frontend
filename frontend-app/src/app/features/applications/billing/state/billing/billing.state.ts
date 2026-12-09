import type { BillingClient, BillingProduct, Invoice } from '../../models/billing.model';

export interface BillingState {
  invoices: Invoice[];
  clients: BillingClient[];
  products: BillingProduct[];
  loading: boolean;
  error: string | null;
}
