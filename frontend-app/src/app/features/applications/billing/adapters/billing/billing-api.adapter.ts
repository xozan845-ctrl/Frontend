import type {
  EmitInvoicePayload,
  Invoice,
  InvoiceStatus,
  PaymentTerm,
} from '../../models/billing.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function fromCents(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return 0;
  return Math.round(parsed) / 100;
}

function toStatus(value: unknown): InvoiceStatus {
  switch (value) {
    case 'borrador':
      return 'borrador';
    case 'pagada':
    case 'pagado':
      return 'pagada';
    case 'anulada':
    case 'anulado':
      return 'anulada';
    default:
      return 'emitida';
  }
}

function toPaymentTerm(value: unknown): PaymentTerm {
  return value === 'credito' ? 'credito' : 'contado';
}

/** Normaliza un comprobante de `/finanzas/comprobantes`. */
export function adaptInvoiceFromBackend(raw: unknown): Invoice | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const numero = toText(raw['numero']);
  const serie = toText(raw['serie']);
  const issuedAt = toText(raw['emitido_en']) || toText(raw['creado_en']);
  if (!id || !issuedAt) return null;
  const cliente = isRecord(raw['datos_cliente']) ? raw['datos_cliente'] : {};
  const number = serie && numero ? `${serie}-${numero}` : numero || serie;
  return {
    id,
    number,
    clientId: toText(raw['parte_id']),
    clientName: toText(cliente['razon_social']) || toText(cliente['nombre'], 'Consumidor final'),
    clientCode: toText(cliente['ruc']),
    issuedAt,
    dueAt: null,
    paymentTerm: toPaymentTerm(cliente['condicion_pago']),
    status: toStatus(raw['estado']),
    lines: [],
    subtotal: fromCents(raw['base_gravada_cents']),
    discountPercent: 0,
    discountAmount: 0,
    taxAmount: fromCents(raw['iva_cents']),
    total: fromCents(raw['total_cents']),
    notes: '',
  };
}

/** Normaliza una lista de comprobantes. */
export function adaptInvoicesFromBackend(response: unknown): Invoice[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptInvoiceFromBackend(raw))
    .filter((invoice): invoice is Invoice => invoice !== null);
}

/** Payload HTTP de emisión. */
export function emitInvoiceToPayload(payload: EmitInvoicePayload): Record<string, unknown> {
  return {
    tipo: payload.tipo,
    orden_id: payload.orderId,
    parte_id: payload.clientPartId ?? null,
    razon_social: payload.businessName.trim(),
    ruc: payload.ruc.trim(),
  };
}
