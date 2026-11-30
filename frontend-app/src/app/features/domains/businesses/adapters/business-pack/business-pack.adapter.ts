import type { BusinessPack, BusinessVertical } from '../../models/business-setup.model';
import {
  array,
  bool,
  json,
  object,
  positiveInteger,
  text,
  unwrap,
} from '../validation/validation.adapter';
export function adaptVerticalsFromBackend(raw: unknown): BusinessVertical[] {
  return array(Array.isArray(raw) ? raw : unwrap(raw))
    .map((value) => {
      const row = object(value);
      return { code: text(row['codigo']), name: text(row['nombre']), active: bool(row['activo']) };
    })
    .filter((vertical) => vertical.active);
}
export function adaptPackFromBackend(raw: unknown): BusinessPack {
  const row = object(unwrap(raw));
  return {
    code: text(row['codigo']),
    version: positiveInteger(row['version']),
    verticalId: text(row['vertical_codigo']),
    name: text(row['nombre']),
    config: json(object(row['config'])),
    regions: array(row['regiones']).map((value) => text(object(value)['codigo'])),
  };
}
export function adaptPacksFromBackend(raw: unknown): BusinessPack[] {
  return array(Array.isArray(raw) ? raw : unwrap(raw)).map(adaptPackFromBackend);
}
