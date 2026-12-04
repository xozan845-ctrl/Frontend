import type {
  Capability,
  CapabilityManifest,
  CapabilityModel,
  PackManifest,
  TaxRegionManifest,
} from '../../models/capability-manifest.model';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Desenvuelve el envelope `{ data }` sin perder respuestas planas. */
function unwrap(raw: unknown): Record<string, unknown> | null {
  const record = asRecord(raw);
  if (!record) return null;
  return asRecord(record['data']) ?? record;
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

function stringList(record: Record<string, unknown>, keys: readonly string[]): string[] {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string' && !!item.trim());
    }
  }
  return [];
}

function array(record: Record<string, unknown>, keys: readonly string[]): unknown[] {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

function adaptCapability(raw: unknown): Capability | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['codigo', 'code', 'capacidad_codigo']);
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

function adaptModel(raw: unknown): CapabilityModel | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['codigo', 'code']);
  if (!code) return null;
  return {
    code,
    name: text(record, ['nombre', 'name'], code),
    description: text(record, ['descripcion', 'description']),
    config: object(record, ['config']),
  };
}

function adaptPack(raw: unknown): PackManifest | undefined {
  const record = asRecord(raw);
  if (!record) return undefined;
  const code = text(record, ['codigo', 'code']);
  if (!code) return undefined;
  return {
    code,
    version: number(record, ['version'], 1),
    name: text(record, ['nombre', 'name'], code),
    config: object(record, ['config']),
  };
}

function adaptRegion(raw: unknown): TaxRegionManifest | undefined {
  const record = asRecord(raw);
  if (!record) return undefined;
  const code = text(record, ['codigo', 'code']);
  if (!code) return undefined;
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
    document: object(record, ['documento_fiscal', 'document', 'fiscalDocument']),
    features: stringList(record, ['features']),
  };
}

/**
 * Normaliza `ManifiestoEmpresaResponseDto` al modelo de dominio.
 * Devuelve `null` si la respuesta no identifica una empresa.
 */
export function adaptCapabilityManifestFromBackend(raw: unknown): CapabilityManifest | null {
  const record = unwrap(raw);
  if (!record) return null;

  const companyId = text(record, ['empresa_id', 'companyId', 'company_id']);
  if (!companyId) return null;

  const capabilities = array(record, ['capacidades', 'capabilities'])
    .map((item) => adaptCapability(item))
    .filter((item): item is Capability => item !== null);

  const declaredFeatures = stringList(record, ['features']);
  const derivedFeatures = capabilities
    .filter((capability) => capability.active)
    .flatMap((capability) => capability.features);
  const regionFeatures =
    adaptRegion(record['region_tributaria'] ?? record['regionTributaria'])?.features ?? [];
  const features = [
    ...new Set([...declaredFeatures, ...derivedFeatures, ...regionFeatures]),
  ].sort();

  return {
    companyId,
    ...(text(record, ['negocio_id', 'businessId', 'business_id'])
      ? { businessId: text(record, ['negocio_id', 'businessId', 'business_id']) }
      : {}),
    ...(text(record, ['vertical_id', 'verticalId', 'vertical'])
      ? { verticalId: text(record, ['vertical_id', 'verticalId', 'vertical']) }
      : {}),
    ...(adaptPack(record['pack']) ? { pack: adaptPack(record['pack']) } : {}),
    ...(adaptRegion(record['region_tributaria'] ?? record['regionTributaria'])
      ? { region: adaptRegion(record['region_tributaria'] ?? record['regionTributaria']) }
      : {}),
    models: array(record, ['modelos', 'models'])
      .map((item) => adaptModel(item))
      .filter((item): item is CapabilityModel => item !== null),
    capabilities,
    features,
  };
}
