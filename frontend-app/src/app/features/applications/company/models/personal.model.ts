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

export interface UpdateCompanyRoleData {
  code?: string;
  name?: string;
  description?: string;
  permissions?: string[];
  active?: boolean;
}

/** Puesto operativo (`/empresas/:id/puestos`). */
export interface CompanyPosition {
  id: string;
  code: string;
  name: string;
  type: string;
  storeId: string | null;
  storeName?: string | null;
  businessId: string | null;
  metadata?: Record<string, unknown> | null;
  active: boolean;
}

export interface CreateCompanyPositionData {
  code: string;
  name: string;
  type?: string;
  storeId?: string | null;
  businessId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface UpdateCompanyPositionData {
  code?: string;
  name?: string;
  type?: string;
  storeId?: string | null;
  businessId?: string | null;
  metadata?: Record<string, unknown> | null;
  active?: boolean;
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

export interface UpdateCompanyAssignmentData {
  roleId?: string;
  storeId?: string | null;
  positionId?: string | null;
  status?: 'activa' | 'suspendida' | 'finalizada';
}

/** Alta de una asignación para un miembro activo de la empresa. */
export interface CreateCompanyAssignmentData {
  userId: string;
  roleId: string;
  storeId?: string | null;
  positionId?: string | null;
  businessId?: string | null;
}

/** Traslado de una asignación a otro negocio de la misma empresa. */
export interface TransferCompanyAssignmentData {
  originBusinessId: string;
  destinationBusinessId: string;
  roleId: string;
  storeId?: string | null;
  positionId?: string | null;
}

/** Opción de miembro activo para asignarle otro rol o alcance. */
export interface CompanyMemberOption {
  userId: string;
  name: string;
  email: string;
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
  channel?: InvitationChannel;
  /** Teléfono usado al compartir por WhatsApp, si se indicó al crear. */
  whatsappPhone?: string;
  emailDelivered?: boolean;
  status: string;
  expiresAt: string | null;
  createdAt: string | null;
  url?: string;
}

/** Fila enriquecida para la tabla de invitaciones (etiquetas y alcance). */
export interface CompanyInvitationRow {
  invitation: CompanyInvitation;
  typeLabel: string;
  statusLabel: string;
  channelLabel: string;
  storeName: string;
  positionName: string;
  businessLabel: string;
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
  whatsappPhone?: string;
}

export interface UpdateCompanyInvitationData {
  name?: string | null;
  type?: 'invitacion' | 'contratacion';
  roleId?: string;
  storeId?: string | null;
  positionId?: string | null;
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

/** Enlace compartible para que una persona cree una tienda del negocio. */
export interface StoreInvitation {
  id: string;
  businessId: string | null;
  status: string;
  expiresAt: string | null;
  createdAt: string | null;
  url: string;
  uses?: number;
}

/** Datos públicos de un enlace para crear tienda (`GET /incorporaciones/tienda/:token`). */
export interface PublicStoreInvitation {
  valid: boolean;
  companyName: string;
  businessName: string;
  expiresAt: string | null;
}

export interface AcceptStoreInvitationData {
  email: string;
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
export type PersonalTab = 'equipo' | 'roles' | 'puestos' | 'invitaciones';
