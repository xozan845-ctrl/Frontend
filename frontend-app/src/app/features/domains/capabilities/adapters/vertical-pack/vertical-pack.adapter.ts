import type { Pack, PackCapability, TaxRegion, Vertical } from '../../models/vertical-pack.model';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function unwrap(raw: unknown): unknown {
  const record = asRecord(raw);
  if (!record) return raw;
  return record['data'] ?? raw;
}

function text(record: Record<string, unknown>, keys: readonly string[], fallback = ''): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string') return value;
  }
  return fallback;
}

function number(record: Record<string, unknown>, keys: readonly string[], fallback = 0): number {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return fallback;
}

function bool(record: Record<string, unknown>, keys: readonly string[], fallback = false): boolean {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'boolean') return value;
  }
  return fallback;
}

function object(record: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  for (const key of keys) {
    const value = asRecord(record[key]);
    if (value) return value;
  }
  return {};
}

function array(record: Record<string, unknown>, keys: readonly string[]): unknown[] {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

function stringList(record: Record<string, unknown>, keys: readonly string[]): string[] {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string' && !!item.trim());
    }
  }
  return [];
}

function adaptVertical(raw: unknown): Vertical | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['codigo', 'code']);
  if (!code) return null;
  return {
    code,
    name: text(record, ['nombre', 'name'], code),
    operationModel: text(record, ['modelo_operacion', 'operationModel', 'operation_model']),
    active: bool(record, ['activo', 'active'], true),
  };
}

function adaptPackCapability(raw: unknown): PackCapability | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['capacidad_codigo', 'codigo', 'code']);
  if (!code) return null;
  return {
    code,
    name: text(record, ['nombre', 'name'], code),
    module: text(record, ['modulo', 'module'], ''),
    active: bool(record, ['activo', 'active'], true),
    config: object(record, ['config']),
    features: stringList(record, ['features']),
  };
}

export function adaptTaxRegionFromBackend(raw: unknown): TaxRegion | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['codigo', 'code']);
  if (!code) return null;
  return {
    code,
    name: text(record, ['nombre', 'name'], code),
    countryIso: text(record, ['pais_iso', 'countryIso', 'country_iso']),
    currency: text(record, ['moneda', 'currency']),
    currencyIso: text(record, ['moneda_iso', 'currencyIso', 'currency_iso']),
    symbol: text(record, ['simbolo_moneda', 'symbol', 'currencySymbol']),
    locale: text(record, ['locale'], 'es-NI'),
    timezone: text(record, ['zona_horaria', 'timezone'], 'America/Managua'),
    vatRate: number(record, ['tasa_iva', 'vatRate', 'vat_rate']),
    irRate: number(record, ['tasa_ir', 'irRate', 'ir_rate']),
    filingPeriodicity: text(record, ['periodicidad_declaracion', 'filingPeriodicity']),
    document: object(record, ['documento_fiscal', 'document', 'fiscalDocument']),
    profile: object(record, ['perfil', 'profile']),
    laws: object(record, ['leyes', 'laws']),
    ...(text(record, ['vigente_desde', 'validFrom', 'valid_from'])
      ? { validFrom: text(record, ['vigente_desde', 'validFrom', 'valid_from']) }
      : {}),
    isDefault: bool(record, ['predeterminada', 'isDefault', 'is_default']),
  };
}

export function adaptVerticalListFromBackend(raw: unknown): Vertical[] {
  const data = unwrap(raw);
  const list = Array.isArray(data) ? data : array(asRecord(data) ?? {}, ['items', 'verticales']);
  return list.map((item) => adaptVertical(item)).filter((item): item is Vertical => item !== null);
}

export function adaptPackFromBackend(raw: unknown): Pack | null {
  const data = unwrap(raw);
  const record = asRecord(data);
  if (!record) return null;
  const code = text(record, ['codigo', 'code']);
  if (!code) return null;
  return {
    code,
    version: number(record, ['version'], 1),
    verticalCode: text(record, ['vertical_codigo', 'verticalCode', 'vertical_code']),
    name: text(record, ['nombre', 'name'], code),
    description: text(record, ['descripcion', 'description']),
    config: object(record, ['config']),
    capabilities: array(record, ['capacidades', 'capabilities'])
      .map((item) => adaptPackCapability(item))
      .filter((item): item is PackCapability => item !== null),
    regions: array(record, ['regiones', 'regions'])
      .map((item) => adaptTaxRegionFromBackend(item))
      .filter((item): item is TaxRegion => item !== null),
  };
}

export function adaptPackListFromBackend(raw: unknown): Pack[] {
  const data = unwrap(raw);
  const list = Array.isArray(data) ? data : array(asRecord(data) ?? {}, ['items', 'packs']);
  return list
    .map((item) => adaptPackFromBackend(item))
    .filter((item): item is Pack => item !== null);
}

export function adaptTaxRegionListFromBackend(raw: unknown): TaxRegion[] {
  const data = unwrap(raw);
  const list = Array.isArray(data) ? data : array(asRecord(data) ?? {}, ['items', 'regiones']);
  return list
    .map((item) => adaptTaxRegionFromBackend(item))
    .filter((item): item is TaxRegion => item !== null);
}
