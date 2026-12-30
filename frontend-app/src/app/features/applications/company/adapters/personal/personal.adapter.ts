import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  IncorporationInvitation,
  InvitationChannel,
  PersonalPermission,
  PublicStoreInvitation,
  StoreInvitation,
} from '../../models/personal.model';

function plainObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function channel(record: Record<string, unknown>): InvitationChannel {
  return text(record, ['canal', 'channel']) === 'whatsapp' ? 'whatsapp' : 'email';
}

function asRecord(value: unknown): Record<string, unknown> | null {
  const unwrapped = unwrapApiSingleResponse<Record<string, unknown>>(value);
  return unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)
    ? (unwrapped as Record<string, unknown>)
    : null;
}

function text(record: Record<string, unknown>, keys: readonly string[], fallback = ''): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value) return value;
  }
  return fallback;
}

function list(raw: unknown): unknown[] {
  return unwrapApiListResponse<unknown>(raw);
}

function permissions(raw: unknown): string[] {
  const record = asRecord(raw);
  const actions = record?.['acciones'] ?? raw;
  return Array.isArray(actions)
    ? actions.filter((action): action is string => typeof action === 'string')
    : [];
}

export function adaptRoleFromBackend(raw: unknown): CompanyRole | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id']);
  if (!id) return null;
  return {
    id,
    code: text(record, ['codigo', 'code']),
    name: text(record, ['nombre', 'name']),
    description: text(record, ['descripcion', 'description']),
    permissions: permissions(record['permisos'] ?? record['permissions']),
    businessId: text(record, ['negocio_id', 'negocioId']) || null,
    active: record['activo'] !== false,
  };
}

export function adaptRoleListFromBackend(raw: unknown): CompanyRole[] {
  return list(raw)
    .map(adaptRoleFromBackend)
    .filter((item): item is CompanyRole => item !== null);
}

export function adaptPositionFromBackend(raw: unknown): CompanyPosition | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id']);
  if (!id) return null;
  return {
    id,
    code: text(record, ['codigo', 'code']),
    name: text(record, ['nombre', 'name']),
    type: text(record, ['tipo', 'type'], 'operativo'),
    storeId: text(record, ['tienda_id', 'tiendaId']) || null,
    storeName: text(record, ['tienda_nombre', 'tiendaNombre']) || null,
    businessId: text(record, ['negocio_id', 'negocioId']) || null,
    metadata: plainObject(record['metadata']),
    active: record['activo'] !== false,
  };
}

export function adaptPositionListFromBackend(raw: unknown): CompanyPosition[] {
  return list(raw)
    .map(adaptPositionFromBackend)
    .filter((item): item is CompanyPosition => item !== null);
}

export function adaptAssignmentFromBackend(raw: unknown): CompanyAssignment | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id']);
  if (!id) return null;
  return {
    id,
    userId: text(record, ['usuario_id', 'usuarioId']),
    userName: text(record, ['usuario_nombre', 'usuarioNombre']),
    userEmail: text(record, ['usuario_correo', 'usuarioCorreo']),
    roleId: text(record, ['rol_empresa_id', 'rolEmpresaId']),
    roleCode: text(record, ['rol_codigo', 'rolCodigo']),
    roleName: text(record, ['rol_nombre', 'rolNombre']),
    storeId: text(record, ['tienda_id', 'tiendaId']) || null,
    storeName: text(record, ['tienda_nombre', 'tiendaNombre']) || null,
    positionId: text(record, ['puesto_id', 'puestoId']) || null,
    positionName: text(record, ['puesto_nombre', 'puestoNombre']) || null,
    businessId: text(record, ['negocio_id', 'negocioId']) || null,
    status: text(record, ['estado', 'status'], 'activa'),
    startAt: text(record, ['inicia_en', 'iniciaEn']) || null,
    endAt: text(record, ['termina_en', 'terminaEn']) || null,
  };
}

export function adaptAssignmentListFromBackend(raw: unknown): CompanyAssignment[] {
  return list(raw)
    .map(adaptAssignmentFromBackend)
    .filter((item): item is CompanyAssignment => item !== null);
}

export function adaptInvitationFromBackend(raw: unknown): CompanyInvitation | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id']);
  if (!id) return null;
  const delivered = record['correo_enviado'] ?? record['correoEnviado'];
  const whatsappPhone = text(record, ['whatsapp_phone', 'whatsappPhone']);
  return {
    id,
    email: text(record, ['correo', 'email']),
    name: text(record, ['nombre', 'name']),
    type: text(record, ['tipo', 'type'], 'invitacion'),
    roleId: text(record, ['rol_empresa_id', 'rolEmpresaId']),
    roleName: text(record, ['rol_nombre', 'rolNombre']),
    companyName: text(record, ['empresa_nombre', 'empresaNombre']) || undefined,
    storeId: text(record, ['tienda_id', 'tiendaId']) || null,
    positionId: text(record, ['puesto_id', 'puestoId']) || null,
    businessId: text(record, ['negocio_id', 'negocioId']) || null,
    channel: channel(record),
    ...(whatsappPhone ? { whatsappPhone } : {}),
    ...(typeof delivered === 'boolean' ? { emailDelivered: delivered } : {}),
    status: text(record, ['estado', 'status'], 'pendiente'),
    expiresAt: text(record, ['expira_en', 'expiraEn']) || null,
    createdAt: text(record, ['creada_en', 'creadaEn']) || null,
    ...(text(record, ['url_invitacion', 'urlInvitacion'])
      ? { url: text(record, ['url_invitacion', 'urlInvitacion']) }
      : {}),
  };
}

export function adaptInvitationListFromBackend(raw: unknown): CompanyInvitation[] {
  return list(raw)
    .map(adaptInvitationFromBackend)
    .filter((item): item is CompanyInvitation => item !== null);
}

export function adaptIncorporationFromBackend(raw: unknown): IncorporationInvitation | null {
  const record = asRecord(raw);
  if (!record || record['valida'] !== true) return null;
  return {
    valid: true,
    email: text(record, ['correo', 'email']),
    name: text(record, ['nombre', 'name']),
    type: text(record, ['tipo', 'type'], 'invitacion'),
    companyName: text(record, ['empresa_nombre', 'empresaNombre']),
    roleName: text(record, ['rol_nombre', 'rolNombre']),
    storeId: text(record, ['tienda_id', 'tiendaId']) || null,
    positionId: text(record, ['puesto_id', 'puestoId']) || null,
    expiresAt: text(record, ['expira_en', 'expiraEn']) || null,
  };
}

export function adaptStoreInvitationFromBackend(raw: unknown): StoreInvitation | null {
  const record = asRecord(raw);
  if (!record) return null;
  const id = text(record, ['id']);
  const url = text(record, ['url_invitacion', 'urlInvitacion', 'url']);
  if (!id || !url) return null;
  return {
    id,
    businessId: text(record, ['negocio_id', 'negocioId']) || null,
    status: text(record, ['estado', 'status'], 'activa'),
    expiresAt: text(record, ['expira_en', 'expiraEn']) || null,
    createdAt: text(record, ['creada_en', 'creadaEn']) || null,
    url,
    ...(typeof record['usos'] === 'number' ? { uses: record['usos'] } : {}),
  };
}

export function adaptStoreInvitationListFromBackend(raw: unknown): StoreInvitation[] {
  return list(raw)
    .map(adaptStoreInvitationFromBackend)
    .filter((item): item is StoreInvitation => item !== null);
}

export function adaptPublicStoreInvitationFromBackend(raw: unknown): PublicStoreInvitation | null {
  const record = asRecord(raw);
  if (!record || record['valida'] !== true) return null;
  return {
    valid: true,
    companyName: text(record, ['empresa_nombre', 'empresaNombre']),
    businessName: text(record, ['negocio_nombre', 'negocioNombre']),
    expiresAt: text(record, ['expira_en', 'expiraEn']) || null,
  };
}

export function adaptPermissionFromBackend(raw: unknown): PersonalPermission | null {
  const record = asRecord(raw);
  if (!record) return null;
  const code = text(record, ['codigo', 'code']);
  if (!code) return null;
  return {
    code,
    module: text(record, ['modulo', 'module'], 'General'),
    label: text(record, ['nombre', 'name', 'label'], code),
    description: text(record, ['descripcion', 'description']),
  };
}

export function adaptPermissionListFromBackend(raw: unknown): PersonalPermission[] {
  return list(raw)
    .map(adaptPermissionFromBackend)
    .filter((item): item is PersonalPermission => item !== null);
}
