/** Fixtures versionados de `/empresas/:id/roles|puestos|asignaciones|invitaciones` (R-C-8). */
export const PERSONAL_ROLES_FIXTURE = {
  data: [
    {
      id: 'rol-1',
      codigo: 'cajero',
      nombre: 'Cajero',
      descripcion: 'Atención en caja',
      permisos: { acciones: ['catalogo.leer', 'ordenes.leer'] },
      negocio_id: null,
      activo: true,
    },
  ],
};

export const PERSONAL_POSITIONS_FIXTURE = {
  data: [
    {
      id: 'puesto-1',
      codigo: 'caja_1',
      nombre: 'Caja 1',
      tipo: 'operativo',
      tienda_id: 'tienda-1',
      negocio_id: 'negocio-1',
      activo: true,
    },
  ],
};

export const PERSONAL_ASSIGNMENTS_FIXTURE = {
  data: [
    {
      id: 'asignacion-1',
      usuario_id: 'usuario-1',
      usuario_nombre: 'Ana Pérez',
      usuario_correo: 'ana@empresa.test',
      rol_empresa_id: 'rol-1',
      rol_codigo: 'cajero',
      rol_nombre: 'Cajero',
      tienda_id: 'tienda-1',
      tienda_nombre: 'Centro',
      puesto_id: 'puesto-1',
      puesto_nombre: 'Caja 1',
      negocio_id: 'negocio-1',
      estado: 'activa',
      inicia_en: '2026-12-01T10:00:00.000Z',
      termina_en: null,
    },
  ],
};

export const PERSONAL_INVITATIONS_FIXTURE = {
  data: [
    {
      id: 'invitacion-1',
      correo: 'nuevo@empresa.test',
      nombre: 'Nuevo',
      tipo: 'contratacion',
      rol_empresa_id: 'rol-1',
      rol_nombre: 'Cajero',
      empresa_nombre: 'Empresa Demo',
      tienda_id: 'tienda-1',
      puesto_id: 'puesto-1',
      negocio_id: 'negocio-1',
      estado: 'pendiente',
      expira_en: '2026-12-16T10:00:00.000Z',
      creada_en: '2026-12-13T10:00:00.000Z',
      url_invitacion: 'https://app.test/incorporacion/token-1',
    },
  ],
};

export const INCORPORATION_FIXTURE = {
  valida: true,
  correo: 'nuevo@empresa.test',
  nombre: 'Nuevo',
  tipo: 'contratacion',
  empresa_nombre: 'Empresa Demo',
  rol_nombre: 'Cajero',
  tienda_id: 'tienda-1',
  puesto_id: null,
  expira_en: '2026-12-16T10:00:00.000Z',
};

export const STORE_INVITATION_FIXTURE = {
  data: [
    {
      id: 'enlace-1',
      empresa_id: 'e-1',
      negocio_id: 'negocio-1',
      estado: 'activa',
      expira_en: '2027-01-06T10:00:00.000Z',
      creada_en: '2026-12-30T10:00:00.000Z',
      usos: 0,
      url_invitacion: 'https://app.test/crear-tienda/enlace-1.firma',
    },
  ],
};

export const PUBLIC_STORE_INVITATION_FIXTURE = {
  valida: true,
  empresa_nombre: 'Empresa Demo',
  negocio_nombre: 'Negocio Principal',
  expira_en: '2027-01-06T10:00:00.000Z',
};
