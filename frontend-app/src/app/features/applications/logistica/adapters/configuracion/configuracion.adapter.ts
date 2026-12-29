import { BackendConfiguracionDTO } from '../../models/configuracion.dto';
import { ConfiguracionLogistica } from '../../models/configuracion.model';

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNullableText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Normaliza la configuración logística; `null` si no es un objeto. */
export function adaptConfiguracionFromBackend(raw: unknown): ConfiguracionLogistica | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = raw as BackendConfiguracionDTO;
  return {
    companyId: toText(data.empresa_id ?? data.empresaId),
    nombreOperacion: toText(data.nombre_operacion ?? data.nombreOperacion) || 'Operación logística',
    telefonoContacto: toNullableText(data.telefono_contacto ?? data.telefonoContacto),
    correoContacto: toNullableText(data.correo_contacto ?? data.correoContacto),
    horaCorte: toNullableText(data.hora_corte ?? data.horaCorte),
    permitirContraentrega: (data.permitir_contraentrega ?? data.permitirContraentrega) === true,
    notificarIncidencias: (data.notificar_incidencias ?? data.notificarIncidencias) !== false,
    configurada: data.configurada === true,
    updatedAt: toNullableText(data.actualizado_en ?? data.actualizadoEn),
  };
}
