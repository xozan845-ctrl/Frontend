import { AuthResponse, User } from '../../models/auth.model';

/**
 * Normaliza cualquier respuesta de usuario de backend a la interfaz User
 */
export function adaptUserFromBackend(raw: unknown, fallbackEmail = ''): User {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Contrato de sesión inválido: falta el usuario.');
  }

  const envelope = raw as Record<string, unknown>;
  const payload = envelope['data'] ?? envelope;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Contrato de sesión inválido: usuario mal formado.');
  }
  const u = payload as Record<string, unknown>;
  const rawId = u['id'] ?? u['_id'] ?? u['userId'] ?? u['user_id'];
  if (
    (typeof rawId !== 'string' || !rawId.trim()) &&
    (typeof rawId !== 'number' || !Number.isFinite(rawId))
  ) {
    throw new Error('Contrato de sesión inválido: falta el identificador.');
  }
  const id = typeof rawId === 'number' ? rawId : String(rawId);

  const email =
    (typeof u['email'] === 'string' && u['email']) ||
    (typeof u['correo'] === 'string' && u['correo']) ||
    fallbackEmail;
  const role = u['role'] ?? u['rol'] ?? (Array.isArray(u['roles']) ? u['roles'][0] : undefined);
  if (!email || typeof role !== 'string' || !role.trim()) {
    throw new Error('Contrato de sesión inválido: faltan correo o rol.');
  }
  const rawName = u['name'] ?? u['nombre'] ?? u['fullName'] ?? u['full_name'] ?? u['username'];
  const name =
    typeof rawName === 'string' && rawName ? rawName : email ? email.split('@')[0] : 'Usuario';
  const tenantId = u['tenant_id'] ?? u['tenantId'];
  const businessId = u['negocio_id'] ?? u['businessId'];
  const personalId = u['personal_id'] ?? u['personalId'];
  const storeId = u['tienda_id'] ?? u['storeId'] ?? u['store_id'];
  const permissions = u['permissions'] ?? u['permisos'];
  if (
    permissions !== undefined &&
    (!Array.isArray(permissions) ||
      permissions.some((permission) => typeof permission !== 'string'))
  ) {
    throw new Error('Contrato de sesión inválido: permisos mal formados.');
  }
  for (const contextId of [tenantId, businessId, storeId]) {
    if (
      contextId !== undefined &&
      contextId !== null &&
      (typeof contextId !== 'string' || !contextId.trim())
    ) {
      throw new Error('Contrato de sesión inválido: contexto mal formado.');
    }
  }
  if (businessId && !tenantId) {
    throw new Error('Contrato de sesión inválido: negocio sin empresa.');
  }
  const logisticsOwnership = u['logistics_ownership'] ?? u['logisticsOwnership'];
  const logisticsCompanyId =
    u['logistics_company_id'] ?? u['logisticsCompanyId'] ?? u['empresa_logistica_id'];
  const logisticsCompanyRole = u['logistics_company_role'] ?? u['logisticsCompanyRole'];

  return {
    id,
    email,
    name,
    role,
    avatar:
      (typeof u['avatar'] === 'string' && u['avatar']) ||
      (typeof u['avatar_url'] === 'string' && u['avatar_url']) ||
      (typeof u['photo'] === 'string' && u['photo']) ||
      undefined,
    ...(typeof tenantId === 'string' && tenantId ? { tenantId } : {}),
    ...(typeof businessId === 'string' && businessId ? { businessId } : {}),
    ...(typeof personalId === 'string' && personalId ? { personalId } : {}),
    ...(typeof storeId === 'string' && storeId ? { storeId } : {}),
    permissions: Array.isArray(permissions)
      ? permissions.filter((permission): permission is string => typeof permission === 'string')
      : [],
    ...(logisticsOwnership === 'company' ||
    logisticsOwnership === 'store' ||
    logisticsOwnership === 'logistics_company'
      ? { logisticsOwnership }
      : {}),
    ...(typeof logisticsCompanyId === 'string' && logisticsCompanyId ? { logisticsCompanyId } : {}),
    ...(logisticsCompanyRole === 'owner' || logisticsCompanyRole === 'member'
      ? { logisticsCompanyRole }
      : {}),
  };
}

/**
 * Normaliza la respuesta completa de autenticación (login / register) de cualquier backend
 */
export function adaptAuthResponseFromBackend(raw: unknown, fallbackEmail = ''): AuthResponse {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Contrato de sesión inválido.');
  }

  const res = raw as Record<string, unknown>;

  // Desenvolver si viene dentro de data
  const rawData = res['data'];
  const data = rawData && typeof rawData === 'object' ? (rawData as Record<string, unknown>) : res;

  // Extraer token de múltiples posibles campos
  const token =
    data['token'] ??
    data['access_token'] ??
    data['jwt'] ??
    data['accessToken'] ??
    res['token'] ??
    res['access_token'] ??
    '';

  // Extraer refresh token (R-SE-1)
  const refreshToken =
    data['refresh_token'] ?? data['refreshToken'] ?? res['refresh_token'] ?? res['refreshToken'];

  // Extraer objeto usuario
  const rawUser =
    data['user'] ??
    data['usuario'] ??
    data['profile'] ??
    res['user'] ??
    res['usuario'] ??
    (data['id'] ? data : null);

  const user = adaptUserFromBackend(rawUser, fallbackEmail);
  if (data['verificacion_requerida'] === true) return { user, verificationRequired: true };
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Contrato de sesión inválido: falta el access token.');
  }

  return {
    user,
    token: typeof token === 'string' ? token : '',
    refreshToken: typeof refreshToken === 'string' ? refreshToken : undefined,
  };
}
