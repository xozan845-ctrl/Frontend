/** Rol configurable de la empresa (`/empresas/:id/roles`). */
export interface CompanyRole {
  id: string;
  code: string;
  name: string;
  description: string;
  permissions: string[];
  businessId: string | null;
  active: boolean;
}

export interface CreateCompanyRoleData {
  code: string;
  name: string;
  description?: string;
  permissions: string[];
  businessId?: string | null;
}

/** Puesto operativo (`/empresas/:id/puestos`). */
export interface CompanyPosition {
  id: string;
  code: string;
  name: string;
  type: string;
  storeId: string | null;
  businessId: string | null;
  active: boolean;
}

export interface CreateCompanyPositionData {
  code: string;
  name: string;
  type?: string;
  storeId?: string | null;
  businessId?: string | null;
}

/** Asignación activa de una persona a un rol/puesto/tienda. */
export interface CompanyAssignment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  storeId: string | null;
  storeName: string | null;
  positionId: string | null;
  positionName: string | null;
  businessId: string | null;
  status: string;
  startAt: string | null;
  endAt: string | null;
}

/** Canal de entrega elegido al crear una invitación de personal. */
export type InvitationChannel = 'email' | 'whatsapp';

/** Invitación de personal (`/empresas/:id/invitaciones/personal`). */
export interface CompanyInvitation {
  id: string;
  email: string;
  name: string;
  type: string;
  roleId: string;
  roleName: string;
  companyName?: string;
  storeId: string | null;
  positionId: string | null;
  businessId: string | null;
  status: string;
  expiresAt: string | null;
  createdAt: string | null;
  url?: string;
}

export interface CreateCompanyInvitationData {
  email: string;
  name?: string;
  type: 'invitacion' | 'contratacion';
  roleId: string;
  storeId?: string | null;
  positionId?: string | null;
  businessId?: string | null;
  channel?: InvitationChannel;
}

/** Datos públicos de una incorporación (`GET /incorporaciones/:token`). */
export interface IncorporationInvitation {
  valid: boolean;
  email: string;
  name: string;
  type: string;
  companyName: string;
  roleName: string;
  storeId: string | null;
  positionId: string | null;
  expiresAt: string | null;
}

export interface AcceptIncorporationData {
  name: string;
  password: string;
}

/** Acción del catálogo de permisos que se puede marcar en un rol. */
export interface PersonalPermission {
  code: string;
  module: string;
  label: string;
  description: string;
}

/** Pestañas del workspace de personal. */
export type PersonalTab = 'equipo' | 'roles' | 'puestos' | 'invitaciones' | 'participacion';
