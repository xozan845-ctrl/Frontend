import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';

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

function fromCents(value: unknown): number {
  return Math.round(toNumber(value)) / 100;
}

/** Normaliza una jurisdicción de `/finanzas/jurisdicciones`. */
export function adaptJurisdictionFromBackend(raw: unknown): TaxJurisdiction | null {
  if (!isRecord(raw)) return null;
  const code = toText(raw['codigo_pais']).toUpperCase();
  const name = toText(raw['nombre']);
  if (!code || !name) return null;
  return {
    code,
    name,
    countryIso: toText(raw['pais_iso']).toUpperCase(),
    subdivision: toText(raw['subdivision']),
    currency: toText(raw['moneda']),
    currencyIso: toText(raw['moneda_iso']).toUpperCase(),
    locale: toText(raw['locale'], 'es-NI'),
    timezone: toText(raw['zona_horaria'], 'America/Managua'),
    vatRate: toNumber(raw['tasa_iva']),
    incomeTaxRate: toNumber(raw['tasa_ir']),
    declarationPeriod: toText(raw['periodicidad_declaracion'], 'mensual'),
    active: raw['activa'] !== false,
  };
}

export function adaptJurisdictionsFromBackend(response: unknown): TaxJurisdiction[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptJurisdictionFromBackend(raw))
    .filter((item): item is TaxJurisdiction => item !== null);
}

/** Normaliza una tasa de `/finanzas/jurisdicciones/{codigo}/tasas`. */
export function adaptRateFromBackend(raw: unknown): TaxRate | null {
  if (!isRecord(raw)) return null;
  const code = toText(raw['codigo']);
  const name = toText(raw['nombre']);
  if (!code || !name) return null;
  return {
    code,
    name,
    rate: toNumber(raw['tasa']),
    exempt: raw['exenta'] === true,
    active: raw['activa'] !== false,
  };
}

export function adaptRatesFromBackend(response: unknown): TaxRate[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptRateFromBackend(raw))
    .filter((item): item is TaxRate => item !== null);
}

/** Normaliza una declaración de `/finanzas/declaraciones`. */
export function adaptDeclarationFromBackend(raw: unknown): TaxDeclaration | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const jurisdiction = toText(raw['jurisdiccion']);
  if (!id || !jurisdiction) return null;
  return {
    id,
    jurisdiction,
    type: toText(raw['tipo']),
    periodStart: toText(raw['periodo_inicio']),
    periodEnd: toText(raw['periodo_fin']),
    taxableBase: fromCents(raw['base_gravada_cents']),
    vatDebit: fromCents(raw['iva_debitado_cents']),
    vatCredit: fromCents(raw['iva_credito_cents']),
    vatPayable: fromCents(raw['iva_a_pagar_cents']),
    incomeTaxPayable: fromCents(raw['ir_a_pagar_cents']),
    total: fromCents(raw['cuota_cents']),
    status: toText(raw['estado'], 'pendiente'),
    generatedAt: toText(raw['generada_en']),
    presentedAt: toText(raw['presentada_en']),
  };
}

export function adaptDeclarationsFromBackend(response: unknown): TaxDeclaration[] {
  if (!Array.isArray(response)) return [];
  return response
    .map((raw) => adaptDeclarationFromBackend(raw))
    .filter((item): item is TaxDeclaration => item !== null);
}

/** Payload de actualización de jurisdicción. */
export function jurisdictionUpdatePayload(input: {
  name: string;
  active: boolean;
  vatRate: number;
  incomeTaxRate: number;
}): Record<string, unknown> {
  return {
    nombre: input.name.trim(),
    activa: input.active,
    tasa_iva_por_mil: Math.round(input.vatRate * 10),
    tasa_ir_por_mil: Math.round(input.incomeTaxRate * 10),
  };
}

/** Payload de tasas. */
export function ratesToPayload(rates: readonly TaxRate[]): Record<string, unknown> {
  return {
    tasas: rates.map((rate) => ({
      codigo: rate.code,
      nombre: rate.name.trim(),
      tasa_por_mil: Math.round(rate.rate * 10),
      exenta: rate.exempt,
      activa: rate.active,
    })),
  };
}
