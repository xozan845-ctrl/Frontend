import type { BusinessManifest } from '../../models/business-manifest.model';
import {
  array,
  bool,
  json,
  object,
  positiveInteger,
  strings,
  text,
  unwrap,
  uuid,
} from '../validation/validation.adapter';

/** Ningún DTO ni configuración sin validar llega a los consumidores del dominio. */
export function adaptBusinessManifestFromBackend(value: unknown): BusinessManifest {
  const raw = object(unwrap(value));
  const pack = raw['pack'] === null ? null : object(raw['pack']);
  const region = raw['region_tributaria'] == null ? null : object(raw['region_tributaria']);
  const capabilities = array(raw['capacidades']).map((value) => {
    const capability = object(value);
    return {
      code: text(capability['codigo']),
      name: text(capability['nombre']),
      module: text(capability['modulo']),
      active: bool(capability['activo']),
      config: json(object(capability['config'])),
      features: strings(capability['features']),
    };
  });
  const features = strings(raw['features']);
  const active = new Set(
    capabilities
      .filter((capability) => capability.active)
      .flatMap((capability) => capability.features),
  );
  const fiscalFeatures = region ? strings(region['features']) : [];
  if (features.some((feature) => !active.has(feature) && !fiscalFeatures.includes(feature)))
    throw new Error('Contrato de negocio inválido: feature sin capacidad activa.');
  if (new Set(capabilities.map((capability) => capability.code)).size !== capabilities.length)
    throw new Error('Contrato de negocio inválido: capacidades duplicadas.');
  const vatRate = region?.['tasa_iva'];
  if (region && (typeof vatRate !== 'number' || !Number.isFinite(vatRate) || vatRate < 0))
    throw new Error('Contrato de negocio inválido: región tributaria.');
  return {
    companyId: uuid(raw['empresa_id']),
    businessId: raw['negocio_id'] == null ? null : uuid(raw['negocio_id']),
    verticalId: raw['vertical_id'] === null ? null : text(raw['vertical_id']),
    pack: pack
      ? {
          code: text(pack['codigo']),
          version: positiveInteger(pack['version']),
          name: text(pack['nombre']),
          config: json(object(pack['config'])),
        }
      : null,
    models: array(raw['modelos']).map((value) => {
      const model = object(value);
      if (typeof model['descripcion'] !== 'string')
        throw new Error('Contrato de negocio inválido: descripción de modelo.');
      return {
        code: text(model['codigo']),
        name: text(model['nombre']),
        description: model['descripcion'],
        config: json(object(model['config'])),
      };
    }),
    capabilities,
    features,
    region: region
      ? {
          code: text(region['codigo']),
          name: text(region['nombre']),
          countryIso: text(region['pais_iso']),
          currency: text(region['moneda']),
          currencyIso: text(region['moneda_iso']),
          currencySymbol: text(region['simbolo_moneda']),
          locale: text(region['locale']),
          timeZone: text(region['zona_horaria']),
          vatRate: vatRate as number,
          fiscalDocument: json(object(region['documento_fiscal'])),
          features: fiscalFeatures,
        }
      : null,
  };
}
