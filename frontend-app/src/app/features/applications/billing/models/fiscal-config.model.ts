/** Configuración fiscal y de facturación electrónica del tenant. */
export interface FiscalConfig {
  companyId: string;
  businessId: string | null;
  jurisdiction: string;
  eInvoicing: boolean;
  pdfFormat: boolean;
  provider: string;
  environment: string;
  certificationStatus: string;
  issuesFiscalReceipt: boolean;
  vatRate: number;
  currency: string;
  currencyIso: string;
  locale: string;
  timeZone: string;
  taxActive: boolean;
  pricesIncludeTax: boolean;
  withholdingActive: boolean;
  withholdingRate: number;
}

/** Campos editables de la configuración fiscal. */
export interface FiscalConfigInput {
  jurisdiction: string;
  eInvoicing: boolean;
  pdfFormat: boolean;
  provider: string;
  environment: string;
  taxActive: boolean;
  pricesIncludeTax: boolean;
}

const CERTIFICATION_LABELS: Readonly<Record<string, string>> = {
  no_aplica: 'No aplica',
  piloto_sin_comprobante: 'Piloto sin comprobante',
  no_certificada: 'No certificada',
  certificada: 'Certificada',
};

export function certificationLabel(status: string): string {
  return CERTIFICATION_LABELS[status] ?? status;
}
