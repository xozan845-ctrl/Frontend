import type { JsonValue } from './business-manifest.model';

export interface BackendBusinessDTO {
  id: string;
  empresa_id: string;
  codigo: string;
  nombre: string;
  vertical_id: string;
  pack_codigo: string | null;
  pack_version: number | null;
  estado: 'activo' | 'suspendido' | 'inactivo';
  es_predeterminado: boolean;
}

export interface BackendBusinessManifestDTO {
  empresa_id: string;
  negocio_id?: string;
  vertical_id: string | null;
  pack: { codigo: string; version: number; nombre: string; config: JsonValue } | null;
  modelos: readonly { codigo: string; nombre: string; descripcion: string; config: JsonValue }[];
  capacidades: readonly {
    codigo: string;
    nombre: string;
    modulo: string;
    activo: boolean;
    config: JsonValue;
    features: readonly string[];
  }[];
  features: readonly string[];
  region_tributaria?: {
    codigo: string;
    nombre: string;
    pais_iso: string;
    moneda: string;
    moneda_iso: string;
    simbolo_moneda: string;
    locale: string;
    zona_horaria: string;
    tasa_iva: number;
    documento_fiscal: JsonValue;
    features: readonly string[];
  };
}
