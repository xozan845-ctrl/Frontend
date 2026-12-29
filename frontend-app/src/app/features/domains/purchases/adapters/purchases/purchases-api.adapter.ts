import { unwrapApiListResponse } from '@core/models/api-response.dto';
import type {
  CreateSupplierInput,
  PurchaseDocumentSettings,
  PurchaseLine,
  PurchaseOrder,
  PurchaseOrderStatus,
  PurchaseOrigin,
  PurchasePaymentMethod,
  PurchaseRecord,
  PurchaseStatus,
  Supplier,
} from '../../models/purchase.model';
import {
  createPurchaseId,
  includes,
  isRecord,
  isValidMoney,
  round2,
  sumLines,
  toDate,
  toIso,
  toNumber,
  toText,
} from './purchases.adapter';
import { sanitizePurchaseDocumentSettings } from './purchases-backend.adapter';

const PURCHASE_STATUS_VALUES: readonly PurchaseStatus[] = ['recibida', 'pendiente', 'anulada'];
const ORDER_STATUS_VALUES: readonly PurchaseOrderStatus[] = ['pendiente', 'convertida', 'anulada'];
const PAYMENT_VALUES: readonly PurchasePaymentMethod[] = [
  'efectivo',
  'tarjeta',
  'transferencia',
  'credito',
  'otro',
];
const COST_TYPE_VALUES = ['inventario', 'servicio', 'gasto', 'otro'] as const;
const ORIGIN_VALUES: readonly PurchaseOrigin[] = ['productos', 'directa'];

function toCents(value: number): number {
  return Math.round(value * 100);
}

function fromCents(value: unknown): number {
  return round2(toNumber(value) / 100);
}

function adaptLineFromBackend(raw: Record<string, unknown>): PurchaseLine | null {
  const name = toText(raw['name']);
  const quantity = round2(toNumber(raw['quantity']));
  const unitCost = fromCents(raw['unitCostCents']);
  if (!name || quantity <= 0 || unitCost < 0) return null;
  return {
    id: toText(raw['id']) || createPurchaseId('line'),
    productId: toText(raw['productId']) || null,
    name,
    sku: toText(raw['sku']),
    quantity,
    unitCost,
    salePrice:
      raw['salePriceCents'] === null || raw['salePriceCents'] === undefined
        ? null
        : fromCents(raw['salePriceCents']),
  };
}

function adaptLinesFromBackend(value: unknown): PurchaseLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (isRecord(item) ? adaptLineFromBackend(item) : null))
    .filter((line): line is PurchaseLine => line !== null);
}

function lineToPayload(line: PurchaseLine): Record<string, unknown> {
  return {
    productId: line.productId,
    name: line.name,
    sku: line.sku,
    quantity: line.quantity,
    unitCostCents: toCents(line.unitCost),
    salePriceCents: line.salePrice === null ? null : toCents(line.salePrice),
  };
}

/** Normaliza un `Registro` de proveedor de `/comercio/proveedores`. */
export function adaptSupplierFromBackend(raw: unknown): Supplier | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const name = toText(raw['name']);
  if (!id || !name) return null;
  return {
    id,
    name,
    ruc: toText(raw['ruc']),
    phone: toText(raw['phone']),
    email: toText(raw['email']),
    address: toText(raw['address']),
    createdAt: toIso(raw['createdAt'], new Date(0).toISOString()),
  };
}

/** Normaliza una lista de proveedores. */
export function adaptSuppliersFromBackend(response: unknown): Supplier[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptSupplierFromBackend(raw))
    .filter((supplier): supplier is Supplier => supplier !== null);
}

/** Payload de alta de proveedor. */
export function supplierToPayload(input: CreateSupplierInput): Record<string, unknown> {
  return {
    name: input.name.trim(),
    ruc: input.ruc?.trim() ?? '',
    phone: input.phone?.trim() ?? '',
    email: input.email?.trim() ?? '',
    address: input.address?.trim() ?? '',
  };
}

/** Normaliza una compra de `/comercio/compras` (montos en centavos). */
export function adaptPurchaseFromBackend(raw: unknown): PurchaseRecord | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const number = toText(raw['number']);
  const date = toDate(raw['date']);
  const lines = adaptLinesFromBackend(raw['lines']);
  const subtotal = sumLines(lines);
  if (!id || !number || !date || lines.length === 0 || !isValidMoney(subtotal)) return null;
  const retention = Math.min(Math.max(0, fromCents(raw['retentionCents'])), round2(subtotal * 0.3));
  return {
    id,
    number,
    date,
    supplierId: toText(raw['supplierId']) || null,
    supplierName: toText(raw['supplierName']) || 'Sin proveedor',
    paymentMethod: includes(PAYMENT_VALUES, raw['paymentMethod'])
      ? raw['paymentMethod']
      : 'efectivo',
    status: includes(PURCHASE_STATUS_VALUES, raw['status']) ? raw['status'] : 'recibida',
    origin: includes(ORIGIN_VALUES, raw['origin']) ? raw['origin'] : 'productos',
    costType: includes(COST_TYPE_VALUES, raw['costType']) ? raw['costType'] : 'inventario',
    lines,
    subtotal,
    retention,
    total: subtotal,
    notes: toText(raw['notes']),
    userName: toText(raw['userName']),
    createdAt: toIso(raw['createdAt'], `${date}T12:00:00.000Z`),
  };
}

/** Normaliza una lista de compras. */
export function adaptPurchasesFromBackend(response: unknown): PurchaseRecord[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptPurchaseFromBackend(raw))
    .filter((purchase): purchase is PurchaseRecord => purchase !== null);
}

/** Normaliza una orden de `/comercio/ordenes-compra`. */
export function adaptOrderFromBackend(raw: unknown): PurchaseOrder | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const number = toText(raw['number']);
  const date = toDate(raw['date']);
  const lines = adaptLinesFromBackend(raw['lines']);
  const total = sumLines(lines);
  if (!id || !number || !date || lines.length === 0 || !isValidMoney(total)) return null;
  return {
    id,
    number,
    date,
    supplierId: toText(raw['supplierId']) || null,
    supplierName: toText(raw['supplierName']) || 'Sin proveedor',
    lines,
    total,
    status: includes(ORDER_STATUS_VALUES, raw['status']) ? raw['status'] : 'pendiente',
    notes: toText(raw['notes']),
    createdAt: toIso(raw['createdAt'], `${date}T12:00:00.000Z`),
  };
}

/** Normaliza una lista de órdenes de compra. */
export function adaptOrdersFromBackend(response: unknown): PurchaseOrder[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptOrderFromBackend(raw))
    .filter((order): order is PurchaseOrder => order !== null);
}

/** Normaliza la configuración de documentos. */
export function adaptDocumentSettingsFromBackend(raw: unknown): PurchaseDocumentSettings {
  return sanitizePurchaseDocumentSettings(raw);
}

/** Payload de alta de compra desde una compra ya validada. */
export function purchaseToPayload(record: PurchaseRecord): Record<string, unknown> {
  return {
    number: record.number,
    date: record.date,
    supplierId: record.supplierId,
    supplierName: record.supplierName === 'Sin proveedor' ? '' : record.supplierName,
    paymentMethod: record.paymentMethod,
    status: record.status,
    origin: record.origin,
    costType: record.costType,
    lines: record.lines.map(lineToPayload),
    notes: record.notes,
    retentionCents: toCents(record.retention),
    userName: record.userName,
  };
}

/** Payload de compra directa: el concepto y el monto salen de la única línea. */
export function directPurchaseToPayload(record: PurchaseRecord): Record<string, unknown> {
  const line = record.lines[0];
  return {
    number: record.number,
    date: record.date,
    supplierId: record.supplierId,
    supplierName: record.supplierName === 'Sin proveedor' ? '' : record.supplierName,
    concept: line?.name ?? 'Compra directa',
    costType: record.costType,
    amountCents: toCents(record.subtotal),
    paymentMethod: record.paymentMethod,
    notes: record.notes,
    retentionCents: toCents(record.retention),
  };
}

/** Payload de alta de producto nuevo comprado. */
export function newProductPurchaseToPayload(record: PurchaseRecord): Record<string, unknown> {
  const line = record.lines[0];
  return {
    number: record.number,
    date: record.date,
    supplierId: record.supplierId,
    supplierName: record.supplierName === 'Sin proveedor' ? '' : record.supplierName,
    productName: line?.name ?? '',
    sku: line?.sku ?? '',
    paymentMethod: record.paymentMethod,
    unitCostCents: toCents(line?.unitCost ?? 0),
    salePriceCents: toCents(line?.salePrice ?? 0),
    quantity: line?.quantity ?? 1,
    notes: record.notes,
  };
}

/** Payload de alta de orden de compra. */
export function orderToPayload(order: PurchaseOrder): Record<string, unknown> {
  return {
    number: order.number,
    date: order.date,
    supplierId: order.supplierId,
    supplierName: order.supplierName === 'Sin proveedor' ? '' : order.supplierName,
    lines: order.lines.map(lineToPayload),
    notes: order.notes,
  };
}

/** Payload de configuración de documentos. */
export function documentSettingsToPayload(
  settings: PurchaseDocumentSettings,
): Record<string, unknown> {
  return {
    logoSize: settings.logoSize,
    headerColor: settings.headerColor,
    matchTableColor: settings.matchTableColor,
    footerMessage: settings.footerMessage,
    showRuc: settings.showRuc,
    showAddress: settings.showAddress,
    showPhone: settings.showPhone,
  };
}
