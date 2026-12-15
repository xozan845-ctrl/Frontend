import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type { FiscalConfig, FiscalConfigInput } from '../../models/fiscal-config.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0;
}

export function adaptFiscalConfigFromBackend(response: unknown): FiscalConfig | null {
  const record = unwrapApiSingleResponse<Record<string, unknown>>(response);
  if (!isRecord(record)) return null;
  const companyId = toText(record['empresa_id']);
  const jurisdiction = toText(record['jurisdiccion']);
  if (!companyId && !jurisdiction) return null;
  return {
    companyId,
    businessId: toText(record['negocio_id']) || null,
    jurisdiction,
    eInvoicing: record['facturacion_electronica'] === true,
    pdfFormat: record['formato_pdf'] === true,
    provider: toText(record['proveedor_electronico'], 'simulado'),
    environment: toText(record['ambiente_electronico'], 'pruebas'),
    certificationStatus: toText(record['certificacion_estado'], 'no_aplica'),
    issuesFiscalReceipt: record['emite_comprobante_fiscal'] === true,
    vatRate: toNumber(record['tasa_iva']),
    currency: toText(record['moneda'], 'C$'),
    currencyIso: toText(record['moneda_iso'], 'NIO'),
    locale: toText(record['locale'], 'es-NI'),
    timeZone: toText(record['zona_horaria'], 'America/Managua'),
    taxActive: record['impuesto_activo'] === true,
    pricesIncludeTax: record['precios_con_impuesto'] === true,
    withholdingActive: record['retencion_activa'] === true,
    withholdingRate: toNumber(record['tasa_retencion']),
  };
}

export function toFiscalConfigPayload(input: FiscalConfigInput): Record<string, unknown> {
  return {
    jurisdiccion: input.jurisdiction,
    facturacion_electronica: input.eInvoicing,
    formato_pdf: input.pdfFormat,
    proveedor_electronico: input.provider,
    ambiente_electronico: input.environment,
    impuesto_activo: input.taxActive,
    precios_con_impuesto: input.pricesIncludeTax,
  };
}
