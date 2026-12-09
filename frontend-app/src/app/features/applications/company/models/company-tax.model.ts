export type TaxesTab = 'jurisdicciones' | 'tasas' | 'declaraciones';

/** Jurisdicción fiscal configurada para la empresa. */
export interface TaxJurisdiction {
  code: string;
  name: string;
  countryIso: string;
  subdivision: string;
  currency: string;
  currencyIso: string;
  locale: string;
  timezone: string;
  vatRate: number;
  incomeTaxRate: number;
  declarationPeriod: string;
  active: boolean;
}

/** Tasa de impuesto de una jurisdicción. */
export interface TaxRate {
  code: string;
  name: string;
  rate: number;
  exempt: boolean;
  active: boolean;
}

/** Declaración tributaria generada. */
export interface TaxDeclaration {
  id: string;
  jurisdiction: string;
  type: string;
  periodStart: string;
  periodEnd: string;
  taxableBase: number;
  vatDebit: number;
  vatCredit: number;
  vatPayable: number;
  incomeTaxPayable: number;
  total: number;
  status: string;
  generatedAt: string;
  presentedAt: string;
}

/** Resultado de una mutación fiscal. */
export interface TaxMutationResult {
  ok: boolean;
  message?: string;
}
