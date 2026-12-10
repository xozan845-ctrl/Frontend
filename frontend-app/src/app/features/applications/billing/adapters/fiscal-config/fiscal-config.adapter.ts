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
  if (!isRecord(response)) return null;
  const companyId = toText(response['empresa_id']);
  const jurisdiction = toText(response['jurisdiccion']);
  if (!companyId && !jurisdiction) return null;
  return {
    companyId,
    businessId: toText(response['negocio_id']) || null,
    jurisdiction,
    eInvoicing: response['facturacion_electronica'] === true,
    pdfFormat: response['formato_pdf'] === true,
    provider: toText(response['proveedor_electronico'], 'simulado'),
    environment: toText(response['ambiente_electronico'], 'pruebas'),
    certificationStatus: toText(response['certificacion_estado'], 'no_aplica'),
    issuesFiscalReceipt: response['emite_comprobante_fiscal'] === true,
    vatRate: toNumber(response['tasa_iva']),
    currency: toText(response['moneda'], 'C$'),
    currencyIso: toText(response['moneda_iso'], 'NIO'),
    locale: toText(response['locale'], 'es-NI'),
    timeZone: toText(response['zona_horaria'], 'America/Managua'),
    taxActive: response['impuesto_activo'] === true,
    pricesIncludeTax: response['precios_con_impuesto'] === true,
    withholdingActive: response['retencion_activa'] === true,
    withholdingRate: toNumber(response['tasa_retencion']),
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
