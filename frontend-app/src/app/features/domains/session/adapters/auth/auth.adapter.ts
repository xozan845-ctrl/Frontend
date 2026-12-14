import { AuthResponse, User } from '../../models/auth.model';

/**
 * Normaliza cualquier respuesta de usuario de backend a la interfaz User
 */
export function adaptUserFromBackend(raw: unknown, fallbackEmail = ''): User {
  if (!raw || typeof raw !== 'object') {
    const defaultName = fallbackEmail ? fallbackEmail.split('@')[0] : 'Usuario';
    return {
      id: `u-${Date.now()}`,
      email: fallbackEmail || 'usuario@ejemplo.com',
      name: defaultName.charAt(0).toUpperCase() + defaultName.slice(1),
    };
  }

  const u = raw as Record<string, unknown>;
  const rawId =
    u['id'] ??
    u['_id'] ??
    u['userId'] ??
    u['user_id'] ??
    `u-${Math.random().toString(36).slice(2, 7)}`;
  const id = typeof rawId === 'number' ? rawId : String(rawId);

  const email =
    (typeof u['email'] === 'string' && u['email']) ||
    (typeof u['correo'] === 'string' && u['correo']) ||
    fallbackEmail ||
    'usuario@ejemplo.com';
  const rawName = u['name'] ?? u['nombre'] ?? u['fullName'] ?? u['full_name'] ?? u['username'];
  const name =
    typeof rawName === 'string' && rawName ? rawName : email ? email.split('@')[0] : 'Usuario';
  const roles = u['roles'];
  const tenantId = u['tenant_id'] ?? u['tenantId'];
  const negocioId =
    u['negocio_id'] ?? u['negocioId'] ?? u['business_id'] ?? u['businessId'] ?? u['negocio_activo'];
  const rolEmpresaId = u['rol_empresa_id'] ?? u['rolEmpresaId'];
  const personalId = u['personal_id'] ?? u['personalId'];
  const storeId = u['tienda_id'] ?? u['storeId'] ?? u['store_id'];
  const permissions = u['permissions'] ?? u['permisos'];
  const logisticsOwnership = u['logistics_ownership'] ?? u['logisticsOwnership'];
  const logisticsCompanyId =
    u['logistics_company_id'] ?? u['logisticsCompanyId'] ?? u['empresa_logistica_id'];
  const logisticsCompanyRole = u['logistics_company_role'] ?? u['logisticsCompanyRole'];

  return {
    id,
    email,
    name,
    role:
      (typeof u['role'] === 'string' && u['role']) ||
      (typeof u['rol'] === 'string' && u['rol']) ||
      (Array.isArray(roles) ? String(roles[0]) : '') ||
      'customer',
    avatar:
      (typeof u['avatar'] === 'string' && u['avatar']) ||
      (typeof u['avatar_url'] === 'string' && u['avatar_url']) ||
      (typeof u['photo'] === 'string' && u['photo']) ||
      undefined,
    ...(typeof tenantId === 'string' && tenantId ? { tenantId } : {}),
    ...(typeof negocioId === 'string' && negocioId ? { negocioId } : {}),
    ...(typeof rolEmpresaId === 'string' && rolEmpresaId ? { rolEmpresaId } : {}),
    ...(typeof personalId === 'string' && personalId ? { personalId } : {}),
    ...(typeof storeId === 'string' && storeId ? { storeId } : {}),
    ...(Array.isArray(permissions)
      ? {
          permissions: permissions.filter(
            (permission): permission is string => typeof permission === 'string',
          ),
        }
      : {}),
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
    return {
      user: adaptUserFromBackend(null, fallbackEmail),
      token: '',
    };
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

  return {
    user,
    token: typeof token === 'string' ? token : '',
    refreshToken: typeof refreshToken === 'string' ? refreshToken : undefined,
  };
}
