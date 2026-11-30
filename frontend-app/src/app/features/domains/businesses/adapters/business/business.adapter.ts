import type { Business } from '../../models/business.model';
import {
  array,
  bool,
  object,
  positiveInteger,
  text,
  unwrap,
  uuid,
} from '../validation/validation.adapter';

export function adaptBusinessFromBackend(value: unknown): Business {
  const raw = object(value);
  const status = text(raw['estado']);
  if (status !== 'activo' && status !== 'suspendido' && status !== 'inactivo')
    throw new Error('Contrato de negocio inválido: estado desconocido.');
  const packCode = raw['pack_codigo'];
  const packVersion = raw['pack_version'];
  if ((packCode === null) !== (packVersion === null))
    throw new Error('Contrato de negocio inválido: pack incompleto.');
  return {
    id: uuid(raw['id']),
    companyId: uuid(raw['empresa_id']),
    code: text(raw['codigo']),
    name: text(raw['nombre']),
    verticalId: text(raw['vertical_id']),
    pack:
      packCode === null ? null : { code: text(packCode), version: positiveInteger(packVersion) },
    status,
    isDefault: bool(raw['es_predeterminado']),
  };
}

export function adaptBusinessesFromBackend(value: unknown): Business[] {
  const items = Array.isArray(value) ? value : unwrap(value);
  const result = array(items).map(adaptBusinessFromBackend);
  if (new Set(result.map((business) => business.id)).size !== result.length)
    throw new Error('Contrato de negocio inválido: identificadores duplicados.');
  return result;
}
