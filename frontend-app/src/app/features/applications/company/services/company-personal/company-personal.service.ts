import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { normalizeInvitationUrl } from './invitation-url.functions';
import { adaptAuthResponseFromBackend, type AuthResponse } from '@domains/session/public-api';
import {
  adaptAssignmentFromBackend,
  adaptAssignmentListFromBackend,
  adaptIncorporationFromBackend,
  adaptInvitationFromBackend,
  adaptInvitationListFromBackend,
  adaptPermissionListFromBackend,
  adaptPositionFromBackend,
  adaptPositionListFromBackend,
  adaptPublicStoreInvitationFromBackend,
  adaptRoleFromBackend,
  adaptRoleListFromBackend,
  adaptStoreInvitationFromBackend,
  adaptStoreInvitationListFromBackend,
} from '../../adapters/personal/personal.adapter';
import { PERSONAL_PERMISSIONS } from '../../constants/personal-permissions.constants';
import type {
  AcceptIncorporationData,
  AcceptStoreInvitationData,
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  CreateCompanyAssignmentData,
  CreateCompanyInvitationData,
  CreateCompanyPositionData,
  CreateCompanyRoleData,
  IncorporationInvitation,
  PersonalPermission,
  PublicStoreInvitation,
  StoreInvitation,
  TransferCompanyAssignmentData,
  UpdateCompanyAssignmentData,
  UpdateCompanyInvitationData,
  UpdateCompanyPositionData,
  UpdateCompanyRoleData,
} from '../../models/personal.model';

/**
 * Administración de personal (`/empresas/:id/roles`, `puestos`,
 * `asignaciones-personal`, `invitaciones/personal`) e incorporaciones públicas.
 * Se provee en las rutas lazy de Personal e incorporación.
 */
@Injectable()
export class CompanyPersonalService {
  private readonly http = inject(HttpClient);
  private readonly companiesEndpoint = environment.apiConfig?.endpoints?.companies || '/empresas';
  private readonly companiesUrl = `${environment.apiUrl}${this.companiesEndpoint}`;
  private readonly incorporationsUrl = `${environment.apiUrl}/incorporaciones`;
  private mockSequence = 0;
  private mockStoreInvitation: StoreInvitation | null = null;

  /** Fixtures sólo para desarrollo/E2E (`dataSource: 'mock'`), con estado mutable. */
  private readonly mockRoles: CompanyRole[] = [
    {
      id: 'rol-demo',
      code: 'cajero',
      name: 'Cajero',
      description: 'Atención en caja y cobros',
      permissions: ['catalogo.leer', 'ordenes.leer'],
      businessId: null,
      active: true,
    },
    {
      id: 'rol-vendedor',
      code: 'vendedor',
      name: 'Vendedor de mostrador',
      description: 'Ventas y atención al cliente',
      permissions: ['catalogo.leer', 'ordenes.leer', 'ordenes.crear'],
      businessId: null,
      active: true,
    },
    {
      id: 'rol-supervisor',
      code: 'supervisor',
      name: 'Supervisor de tienda',
      description: 'Supervisión operativa de tienda',
      permissions: ['catalogo.leer', 'ordenes.leer', 'reportes.leer'],
      businessId: null,
      active: false,
    },
    {
      id: 'rol-empresario',
      code: 'empresario',
      name: 'Empresario',
      description: 'Rol base con acceso completo a la empresa',
      permissions: ['personal.gestionar', 'catalogo.leer', 'ordenes.leer'],
      businessId: null,
      active: true,
    },
  ];

  private readonly mockPositions: CompanyPosition[] = [
    {
      id: 'puesto-demo',
      code: 'caja_1',
      name: 'Caja 1',
      type: 'operativo',
      storeId: 'tienda-demo',
      storeName: 'Tienda Demo',
      businessId: null,
      metadata: { zona: 'mostrador' },
      active: true,
    },
    {
      id: 'puesto-bodega',
      code: 'bodega',
      name: 'Bodega',
      type: 'operativo',
      storeId: 'tienda-norte',
      storeName: 'Tienda Norte',
      businessId: null,
      metadata: null,
      active: false,
    },
  ];

  private readonly mockAssignments: CompanyAssignment[] = [
    {
      id: 'asignacion-ana',
      userId: 'staff-ana',
      userName: 'Ana Pérez',
      userEmail: 'ana@empresa.test',
      roleId: 'rol-vendedor',
      roleCode: 'vendedor',
      roleName: 'Vendedor de mostrador',
      storeId: 'tienda-demo',
      storeName: 'Tienda Demo',
      positionId: 'puesto-demo',
      positionName: 'Caja 1',
      businessId: 'negocio-demo',
      status: 'activa',
      startAt: '2026-01-15T12:00:00.000Z',
      endAt: null,
    },
    {
      id: 'asignacion-luis',
      userId: 'staff-luis',
      userName: 'Luis Méndez',
      userEmail: 'luis@empresa.test',
      roleId: 'rol-demo',
      roleCode: 'cajero',
      roleName: 'Cajero',
      storeId: 'tienda-norte',
      storeName: 'Tienda Norte',
      positionId: null,
      positionName: null,
      businessId: 'negocio-demo',
      status: 'suspendida',
      startAt: '2026-02-01T12:00:00.000Z',
      endAt: null,
    },
    {
      id: 'asignacion-owner',
      userId: 'usuario-empresario',
      userName: 'Rosa Empresaria',
      userEmail: 'empresario@tienda.test',
      roleId: 'rol-empresario',
      roleCode: 'empresario',
      roleName: 'Empresario',
      storeId: null,
      storeName: null,
      positionId: null,
      positionName: null,
      businessId: null,
      status: 'activa',
      startAt: '2025-12-01T12:00:00.000Z',
      endAt: null,
    },
    {
      id: 'asignacion-historial',
      userId: 'staff-carla',
      userName: 'Carla Ruiz',
      userEmail: 'carla@empresa.test',
      roleId: 'rol-demo',
      roleCode: 'cajero',
      roleName: 'Cajero',
      storeId: 'tienda-demo',
      storeName: 'Tienda Demo',
      positionId: 'puesto-demo',
      positionName: 'Caja 1',
      businessId: 'negocio-demo',
      status: 'finalizada',
      startAt: '2025-06-01T12:00:00.000Z',
      endAt: '2025-11-30T12:00:00.000Z',
    },
  ];

  private readonly mockInvitations: CompanyInvitation[] = [
    {
      id: 'invitacion-demo',
      email: 'nuevo@empresa.test',
      name: 'Nuevo Talento',
      type: 'invitacion',
      roleId: 'rol-demo',
      roleName: 'Cajero',
      companyName: 'Empresa Demo',
      storeId: 'tienda-demo',
      positionId: 'puesto-demo',
      businessId: 'negocio-demo',
      channel: 'email',
      emailDelivered: false,
      status: 'pendiente',
      expiresAt: '2099-12-31T12:00:00.000Z',
      createdAt: '2026-03-01T12:00:00.000Z',
      url: `${environment.frontendUrl}/incorporacion/token-invitacion-demo`,
    },
    {
      id: 'invitacion-vencida',
      email: 'vencida@empresa.test',
      name: 'Invitación vencida',
      type: 'contratacion',
      roleId: 'rol-vendedor',
      roleName: 'Vendedor de mostrador',
      companyName: 'Empresa Demo',
      storeId: 'tienda-norte',
      positionId: null,
      businessId: 'negocio-demo',
      channel: 'whatsapp',
      status: 'expirada',
      expiresAt: '2026-01-01T12:00:00.000Z',
      createdAt: '2025-12-28T12:00:00.000Z',
      url: `${environment.frontendUrl}/incorporacion/token-invitacion-vencida`,
    },
  ];

  private mockNext(prefix: string): string {
    this.mockSequence += 1;
    return `${prefix}-${this.mockSequence}`;
  }

  private mockRole(roleId: string): { code: string; name: string } {
    const role = this.mockRoles.find((item) => item.id === roleId);
    return { code: role?.code ?? roleId, name: role?.name ?? 'Rol demo' };
  }

  private mockStoreName(storeId: string | null | undefined): string | null {
    if (storeId === 'tienda-demo') return 'Tienda Demo';
    if (storeId === 'tienda-norte') return 'Tienda Norte';
    return null;
  }

  private mockPositionName(positionId: string | null | undefined): string | null {
    if (!positionId) return null;
    return this.mockPositions.find((item) => item.id === positionId)?.name ?? null;
  }

  private copyAssignment(assignment: CompanyAssignment): CompanyAssignment {
    return { ...assignment };
  }

  private copyInvitation(invitation: CompanyInvitation): CompanyInvitation {
    return { ...invitation };
  }

  private isMock(): boolean {
    return environment.apiConfig?.dataSource === 'mock';
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }

  listPermissions(companyId: string): Observable<PersonalPermission[]> {
    if (this.isMock()) {
      return of([...PERSONAL_PERMISSIONS]).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/permisos`)
      .pipe(
        map(adaptPermissionListFromBackend),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los permisos.'))),
        ),
      );
  }

  listRoles(companyId: string): Observable<CompanyRole[]> {
    if (this.isMock()) {
      return of(
        this.mockRoles.map((role) => ({ ...role, permissions: [...role.permissions] })),
      ).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/roles`)
      .pipe(
        map(adaptRoleListFromBackend),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los roles.'))),
        ),
      );
  }

  createRole(companyId: string, data: CreateCompanyRoleData): Observable<CompanyRole> {
    if (this.isMock()) {
      const role: CompanyRole = {
        id: this.mockNext(`rol-${data.code}`),
        code: data.code,
        name: data.name,
        description: data.description ?? '',
        permissions: [...data.permissions],
        businessId: data.businessId ?? null,
        active: true,
      };
      this.mockRoles.push(role);
      return of({ ...role, permissions: [...role.permissions] }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/roles`, {
        codigo: data.code,
        nombre: data.name,
        descripcion: data.description ?? '',
        permisos: { acciones: data.permissions },
        ...(data.businessId ? { negocio_id: data.businessId } : {}),
      })
      .pipe(
        map((response) => {
          const role = adaptRoleFromBackend(response);
          if (!role) throw new Error('No se pudo interpretar el rol creado.');
          return role;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear el rol.'))),
        ),
      );
  }

  updateRole(
    companyId: string,
    roleId: string,
    data: UpdateCompanyRoleData,
  ): Observable<CompanyRole> {
    if (this.isMock()) {
      const index = this.mockRoles.findIndex((role) => role.id === roleId);
      const current = index >= 0 ? this.mockRoles[index] : null;
      const updated: CompanyRole = current
        ? {
            ...current,
            ...(data.code !== undefined ? { code: data.code } : {}),
            ...(data.name !== undefined ? { name: data.name } : {}),
            ...(data.description !== undefined ? { description: data.description } : {}),
            ...(data.permissions !== undefined ? { permissions: [...data.permissions] } : {}),
            ...(data.active !== undefined ? { active: data.active } : {}),
          }
        : {
            id: roleId,
            code: data.code ?? roleId,
            name: data.name ?? roleId,
            description: data.description ?? '',
            permissions: data.permissions ?? [],
            businessId: null,
            active: data.active ?? true,
          };
      if (index >= 0) this.mockRoles[index] = updated;
      return of({ ...updated, permissions: [...updated.permissions] }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.code !== undefined) body['codigo'] = data.code;
    if (data.name !== undefined) body['nombre'] = data.name;
    if (data.description !== undefined) body['descripcion'] = data.description;
    if (data.permissions !== undefined) body['permisos'] = { acciones: data.permissions };
    if (data.active !== undefined) body['activo'] = data.active;
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/roles/${encodeURIComponent(roleId)}`,
        body,
      )
      .pipe(
        map((response) => {
          const role = adaptRoleFromBackend(response);
          if (!role) throw new Error('No se pudo interpretar el rol actualizado.');
          return role;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el rol.'))),
        ),
      );
  }

  deleteRole(companyId: string, roleId: string): Observable<boolean> {
    if (this.isMock()) {
      const index = this.mockRoles.findIndex((role) => role.id === roleId);
      if (index >= 0) this.mockRoles.splice(index, 1);
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .delete<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/roles/${encodeURIComponent(roleId)}`,
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo eliminar el rol.'))),
        ),
      );
  }

  listPositions(companyId: string): Observable<CompanyPosition[]> {
    if (this.isMock()) {
      return of(
        this.mockPositions.map((position) => ({
          ...position,
          ...(position.metadata ? { metadata: { ...position.metadata } } : {}),
        })),
      ).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/puestos`)
      .pipe(
        map(adaptPositionListFromBackend),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los puestos.'))),
        ),
      );
  }

  createPosition(companyId: string, data: CreateCompanyPositionData): Observable<CompanyPosition> {
    if (this.isMock()) {
      const position: CompanyPosition = {
        id: this.mockNext(`puesto-${data.code}`),
        code: data.code,
        name: data.name,
        type: data.type ?? 'operativo',
        storeId: data.storeId ?? null,
        storeName: this.mockStoreName(data.storeId),
        businessId: data.businessId ?? null,
        metadata: data.metadata ? { ...data.metadata } : null,
        active: true,
      };
      this.mockPositions.push(position);
      return of({ ...position }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/puestos`, {
        codigo: data.code,
        nombre: data.name,
        tipo: data.type ?? 'operativo',
        ...(data.storeId ? { tienda_id: data.storeId } : {}),
        ...(data.businessId ? { negocio_id: data.businessId } : {}),
        ...(data.metadata ? { metadata: data.metadata } : {}),
      })
      .pipe(
        map((response) => {
          const position = adaptPositionFromBackend(response);
          if (!position) throw new Error('No se pudo interpretar el puesto creado.');
          return position;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear el puesto.'))),
        ),
      );
  }

  updatePosition(
    companyId: string,
    positionId: string,
    data: UpdateCompanyPositionData,
  ): Observable<CompanyPosition> {
    if (this.isMock()) {
      const index = this.mockPositions.findIndex((position) => position.id === positionId);
      const current = index >= 0 ? this.mockPositions[index] : null;
      const updated: CompanyPosition = current
        ? {
            ...current,
            ...(data.code !== undefined ? { code: data.code } : {}),
            ...(data.name !== undefined ? { name: data.name } : {}),
            ...(data.type !== undefined ? { type: data.type } : {}),
            ...(data.storeId !== undefined
              ? { storeId: data.storeId, storeName: this.mockStoreName(data.storeId) }
              : {}),
            ...(data.metadata !== undefined
              ? { metadata: data.metadata ? { ...data.metadata } : null }
              : {}),
            ...(data.active !== undefined ? { active: data.active } : {}),
          }
        : {
            id: positionId,
            code: data.code ?? positionId,
            name: data.name ?? positionId,
            type: data.type ?? 'operativo',
            storeId: data.storeId ?? null,
            storeName: this.mockStoreName(data.storeId),
            businessId: data.businessId ?? null,
            metadata: data.metadata ? { ...data.metadata } : null,
            active: data.active ?? true,
          };
      if (index >= 0) this.mockPositions[index] = updated;
      return of({ ...updated }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.code !== undefined) body['codigo'] = data.code;
    if (data.name !== undefined) body['nombre'] = data.name;
    if (data.type !== undefined) body['tipo'] = data.type;
    if (data.storeId !== undefined) body['tienda_id'] = data.storeId;
    if (data.businessId !== undefined) body['negocio_id'] = data.businessId;
    if (data.metadata !== undefined) body['metadata'] = data.metadata;
    if (data.active !== undefined) body['activo'] = data.active;
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/puestos/${encodeURIComponent(positionId)}`,
        body,
      )
      .pipe(
        map((response) => {
          const position = adaptPositionFromBackend(response);
          if (!position) throw new Error('No se pudo interpretar el puesto actualizado.');
          return position;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el puesto.'))),
        ),
      );
  }

  deletePosition(companyId: string, positionId: string): Observable<boolean> {
    if (this.isMock()) {
      const index = this.mockPositions.findIndex((position) => position.id === positionId);
      if (index >= 0) this.mockPositions.splice(index, 1);
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .delete<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/puestos/${encodeURIComponent(positionId)}`,
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo eliminar el puesto.'))),
        ),
      );
  }

  listAssignments(companyId: string): Observable<CompanyAssignment[]> {
    if (this.isMock()) {
      return of(this.mockAssignments.map((assignment) => this.copyAssignment(assignment))).pipe(
        delay(100),
      );
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/asignaciones-personal`)
      .pipe(
        map(adaptAssignmentListFromBackend),
        catchError((error) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudieron cargar las asignaciones.')),
          ),
        ),
      );
  }

  createAssignment(
    companyId: string,
    data: CreateCompanyAssignmentData,
  ): Observable<CompanyAssignment> {
    if (this.isMock()) {
      const member = this.mockAssignments.find((item) => item.userId === data.userId);
      const role = this.mockRole(data.roleId);
      const assignment: CompanyAssignment = {
        id: this.mockNext('asignacion'),
        userId: data.userId,
        userName: member?.userName ?? 'Persona Demo',
        userEmail: member?.userEmail ?? 'persona@demo.test',
        roleId: data.roleId,
        roleCode: role.code,
        roleName: role.name,
        storeId: data.storeId ?? null,
        storeName: this.mockStoreName(data.storeId),
        positionId: data.positionId ?? null,
        positionName: this.mockPositionName(data.positionId),
        businessId: data.businessId ?? null,
        status: 'activa',
        startAt: new Date().toISOString(),
        endAt: null,
      };
      this.mockAssignments.push(assignment);
      return of(this.copyAssignment(assignment)).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/asignaciones-personal`,
        {
          usuario_id: data.userId,
          rol_empresa_id: data.roleId,
          ...(data.storeId ? { tienda_id: data.storeId } : {}),
          ...(data.positionId ? { puesto_id: data.positionId } : {}),
          ...(data.businessId ? { negocio_id: data.businessId } : {}),
        },
      )
      .pipe(
        map((response) => {
          const assignment = adaptAssignmentFromBackend(response);
          if (!assignment) throw new Error('No se pudo interpretar la asignación creada.');
          return assignment;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear la asignación.'))),
        ),
      );
  }

  transferAssignment(
    companyId: string,
    userId: string,
    data: TransferCompanyAssignmentData,
  ): Observable<boolean> {
    if (this.isMock()) {
      const assignment = this.mockAssignments.find(
        (item) =>
          item.userId === userId &&
          item.businessId === data.originBusinessId &&
          item.status !== 'finalizada',
      );
      if (assignment) {
        const role = this.mockRole(data.roleId);
        assignment.businessId = data.destinationBusinessId;
        assignment.roleId = data.roleId;
        assignment.roleCode = role.code;
        assignment.roleName = role.name;
        assignment.storeId = data.storeId ?? null;
        assignment.storeName = this.mockStoreName(data.storeId);
        assignment.positionId = data.positionId ?? null;
        assignment.positionName = this.mockPositionName(data.positionId);
      }
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/personal/${encodeURIComponent(userId)}/transferir`,
        {
          origen_id: data.originBusinessId,
          destino_id: data.destinationBusinessId,
          rol_empresa_id: data.roleId,
          ...(data.storeId ? { tienda_id: data.storeId } : {}),
          ...(data.positionId ? { puesto_id: data.positionId } : {}),
        },
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo transferir la asignación.'))),
        ),
      );
  }

  updateAssignment(
    companyId: string,
    assignmentId: string,
    data: UpdateCompanyAssignmentData,
  ): Observable<CompanyAssignment> {
    if (this.isMock()) {
      const index = this.mockAssignments.findIndex((item) => item.id === assignmentId);
      const current = index >= 0 ? this.mockAssignments[index] : null;
      const role = this.mockRole(data.roleId ?? current?.roleId ?? 'rol-demo');
      const updated: CompanyAssignment = current
        ? {
            ...current,
            ...(data.roleId !== undefined
              ? { roleId: data.roleId, roleCode: role.code, roleName: role.name }
              : {}),
            ...(data.storeId !== undefined
              ? { storeId: data.storeId, storeName: this.mockStoreName(data.storeId) }
              : {}),
            ...(data.positionId !== undefined
              ? {
                  positionId: data.positionId,
                  positionName: this.mockPositionName(data.positionId),
                }
              : {}),
            ...(data.status !== undefined
              ? {
                  status: data.status,
                  ...(data.status === 'finalizada' ? { endAt: new Date().toISOString() } : {}),
                }
              : {}),
          }
        : {
            id: assignmentId,
            userId: 'staff-demo',
            userName: 'Persona Demo',
            userEmail: 'persona@demo.test',
            roleId: data.roleId ?? 'rol-demo',
            roleCode: 'vendedor',
            roleName: 'Vendedor',
            storeId: data.storeId ?? null,
            storeName: this.mockStoreName(data.storeId),
            positionId: data.positionId ?? null,
            positionName: this.mockPositionName(data.positionId),
            businessId: null,
            status: data.status ?? 'activa',
            startAt: null,
            endAt: data.status === 'finalizada' ? new Date().toISOString() : null,
          };
      if (index >= 0) this.mockAssignments[index] = updated;
      return of(this.copyAssignment(updated)).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.roleId !== undefined) body['rol_empresa_id'] = data.roleId;
    if (data.storeId !== undefined) body['tienda_id'] = data.storeId;
    if (data.positionId !== undefined) body['puesto_id'] = data.positionId;
    if (data.status !== undefined) body['estado'] = data.status;
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/asignaciones-personal/${encodeURIComponent(assignmentId)}`,
        body,
      )
      .pipe(
        map((response) => {
          const assignment = adaptAssignmentFromBackend(response);
          if (!assignment) throw new Error('No se pudo interpretar la asignación actualizada.');
          return assignment;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la asignación.'))),
        ),
      );
  }

  deleteAssignment(companyId: string, assignmentId: string): Observable<boolean> {
    if (this.isMock()) {
      const assignment = this.mockAssignments.find((item) => item.id === assignmentId);
      if (assignment) {
        assignment.status = 'finalizada';
        assignment.endAt = new Date().toISOString();
      }
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .delete<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/asignaciones-personal/${encodeURIComponent(assignmentId)}`,
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo finalizar la asignación.'))),
        ),
      );
  }

  listInvitations(companyId: string): Observable<CompanyInvitation[]> {
    if (this.isMock()) {
      return of(this.mockInvitations.map((invitation) => this.copyInvitation(invitation))).pipe(
        delay(100),
      );
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal`)
      .pipe(
        map(adaptInvitationListFromBackend),
        catchError((error) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudieron cargar las invitaciones.')),
          ),
        ),
      );
  }

  createInvitation(
    companyId: string,
    data: CreateCompanyInvitationData,
  ): Observable<CompanyInvitation> {
    if (this.isMock()) {
      const id = this.mockNext('invitacion');
      const role = this.mockRole(data.roleId);
      const channel = data.channel ?? 'email';
      const invitation: CompanyInvitation = {
        id,
        email: data.email,
        name: data.name ?? '',
        type: data.type,
        roleId: data.roleId,
        roleName: role.name,
        companyName: 'Empresa Demo',
        storeId: data.storeId ?? null,
        positionId: data.positionId ?? null,
        businessId: data.businessId ?? null,
        channel,
        ...(channel === 'whatsapp' && data.whatsappPhone
          ? { whatsappPhone: data.whatsappPhone.trim() }
          : {}),
        ...(channel === 'email' ? { emailDelivered: true } : {}),
        status: 'pendiente',
        expiresAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
        createdAt: new Date().toISOString(),
        url: `${environment.frontendUrl}/incorporacion/token-${id}`,
      };
      this.mockInvitations.unshift(invitation);
      return of(this.copyInvitation(invitation)).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal`,
        {
          correo: data.email,
          ...(data.name ? { nombre: data.name } : {}),
          tipo: data.type,
          canal: data.channel ?? 'email',
          ...(data.channel === 'whatsapp' && data.whatsappPhone?.trim()
            ? { whatsapp_phone: data.whatsappPhone.trim() }
            : {}),
          rol_empresa_id: data.roleId,
          ...(data.storeId ? { tienda_id: data.storeId } : {}),
          ...(data.positionId ? { puesto_id: data.positionId } : {}),
          ...(data.businessId ? { negocio_id: data.businessId } : {}),
        },
      )
      .pipe(
        map((response) => {
          const invitation = adaptInvitationFromBackend(response);
          if (!invitation) throw new Error('No se pudo interpretar la invitación creada.');
          const url = invitation.url
            ? normalizeInvitationUrl(invitation.url, environment.frontendUrl)
            : undefined;
          return url ? { ...invitation, url } : invitation;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear la invitación.'))),
        ),
      );
  }

  updateInvitation(
    companyId: string,
    invitationId: string,
    data: UpdateCompanyInvitationData,
  ): Observable<CompanyInvitation> {
    if (this.isMock()) {
      const index = this.mockInvitations.findIndex((item) => item.id === invitationId);
      const current = index >= 0 ? this.mockInvitations[index] : null;
      const role = this.mockRole(data.roleId ?? current?.roleId ?? 'rol-demo');
      const updated: CompanyInvitation = current
        ? {
            ...current,
            ...(data.name !== undefined ? { name: data.name ?? '' } : {}),
            ...(data.type !== undefined ? { type: data.type } : {}),
            ...(data.roleId !== undefined ? { roleId: data.roleId, roleName: role.name } : {}),
            ...(data.storeId !== undefined ? { storeId: data.storeId } : {}),
            ...(data.positionId !== undefined ? { positionId: data.positionId } : {}),
          }
        : {
            id: invitationId,
            email: 'nuevo@empresa.test',
            name: data.name ?? '',
            type: data.type ?? 'invitacion',
            roleId: data.roleId ?? 'rol-demo',
            roleName: role.name,
            storeId: data.storeId ?? null,
            positionId: data.positionId ?? null,
            businessId: null,
            status: 'pendiente',
            expiresAt: null,
            createdAt: null,
          };
      if (index >= 0) this.mockInvitations[index] = updated;
      return of(this.copyInvitation(updated)).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.name !== undefined) body['nombre'] = data.name;
    if (data.type !== undefined) body['tipo'] = data.type;
    if (data.roleId !== undefined) body['rol_empresa_id'] = data.roleId;
    if (data.storeId !== undefined) body['tienda_id'] = data.storeId;
    if (data.positionId !== undefined) body['puesto_id'] = data.positionId;
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal/${encodeURIComponent(invitationId)}`,
        body,
      )
      .pipe(
        map((response) => {
          const invitation = adaptInvitationFromBackend(response);
          if (!invitation) throw new Error('No se pudo interpretar la invitación actualizada.');
          return invitation;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la invitación.'))),
        ),
      );
  }

  deleteInvitation(companyId: string, invitationId: string): Observable<boolean> {
    if (this.isMock()) {
      const index = this.mockInvitations.findIndex((item) => item.id === invitationId);
      if (index >= 0) this.mockInvitations.splice(index, 1);
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .delete<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal/${encodeURIComponent(invitationId)}`,
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo eliminar la invitación.'))),
        ),
      );
  }

  revokeInvitation(companyId: string, invitationId: string): Observable<boolean> {
    if (this.isMock()) {
      const invitation = this.mockInvitations.find((item) => item.id === invitationId);
      if (invitation) invitation.status = 'revocada';
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal/${encodeURIComponent(invitationId)}/revocar`,
        {},
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo revocar la invitación.'))),
        ),
      );
  }

  resendInvitation(companyId: string, invitationId: string): Observable<CompanyInvitation> {
    if (this.isMock()) {
      const index = this.mockInvitations.findIndex((item) => item.id === invitationId);
      const current = index >= 0 ? this.mockInvitations[index] : null;
      const updated: CompanyInvitation = current
        ? {
            ...current,
            status: 'pendiente',
            expiresAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
            url: `${environment.frontendUrl}/incorporacion/token-${invitationId}-${Date.now()}`,
          }
        : {
            id: invitationId,
            email: 'nuevo@empresa.test',
            name: 'Nuevo',
            type: 'invitacion',
            roleId: 'rol-demo',
            roleName: 'Rol demo',
            storeId: null,
            positionId: null,
            businessId: null,
            channel: 'email' as const,
            emailDelivered: true,
            status: 'pendiente',
            expiresAt: null,
            createdAt: null,
            url: `${environment.frontendUrl}/incorporacion/mock-token`,
          };
      if (index >= 0) this.mockInvitations[index] = updated;
      return of(this.copyInvitation(updated)).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/personal/${encodeURIComponent(invitationId)}/reenviar`,
        {},
      )
      .pipe(
        map((response) => {
          const invitation = adaptInvitationFromBackend(response);
          if (!invitation) throw new Error('No se pudo interpretar la invitación reenviada.');
          const url = invitation.url
            ? normalizeInvitationUrl(invitation.url, environment.frontendUrl)
            : undefined;
          return url ? { ...invitation, url } : invitation;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo reenviar la invitación.'))),
        ),
      );
  }

  getIncorporation(token: string): Observable<IncorporationInvitation> {
    if (this.isMock()) {
      return of({
        valid: true,
        email: 'persona@demo.test',
        name: 'Persona Demo',
        type: 'invitacion',
        companyName: 'Empresa Demo',
        roleName: 'Cajero',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
        expiresAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http.get<unknown>(`${this.incorporationsUrl}/${encodeURIComponent(token)}`).pipe(
      map((response) => {
        const invitation = adaptIncorporationFromBackend(response);
        if (!invitation) throw new Error('No se pudo interpretar la invitación.');
        return invitation;
      }),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'La invitación no existe o ya expiró.'))),
      ),
    );
  }

  acceptIncorporation(token: string, data: AcceptIncorporationData): Observable<AuthResponse> {
    if (this.isMock()) {
      return of({
        user: {
          id: 'staff-demo',
          email: 'persona@demo.test',
          name: data.name,
          role: 'operativo',
          tenantId: 'empresa-demo',
          negocioId: 'negocio-demo',
        },
        token: 'mock-staff-token',
        refreshToken: 'mock-staff-refresh',
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.incorporationsUrl}/${encodeURIComponent(token)}/aceptar`, {
        nombre: data.name,
        contrasena: data.password,
      })
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo aceptar la incorporación.'))),
        ),
      );
  }

  acceptExistingIncorporation(token: string): Observable<AuthResponse> {
    if (this.isMock()) {
      return of({
        user: {
          id: 'staff-demo',
          email: 'persona@demo.test',
          name: 'Persona Demo',
          role: 'operativo',
          tenantId: 'empresa-demo',
          negocioId: 'negocio-demo',
        },
        token: 'mock-staff-token',
        refreshToken: 'mock-staff-refresh',
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.incorporationsUrl}/${encodeURIComponent(token)}/aceptar-existente`, {})
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError((error) =>
          throwError(
            () =>
              new Error(toUserMessage(error, 'No se pudo aceptar la incorporación con tu cuenta.')),
          ),
        ),
      );
  }

  getStoreInvitation(
    companyId: string,
    businessId?: string | null,
  ): Observable<StoreInvitation | null> {
    if (this.isMock()) {
      return of(this.mockStoreInvitation ? { ...this.mockStoreInvitation } : null).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const query = businessId ? `?negocio_id=${encodeURIComponent(businessId)}` : '';
    return this.http
      .get<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/tienda${query}`,
      )
      .pipe(
        map((response) => {
          const items = adaptStoreInvitationListFromBackend(response);
          const active = items.find((item) => item.status === 'activa') ?? items[0] ?? null;
          if (!active) return null;
          return { ...active, url: normalizeInvitationUrl(active.url, environment.frontendUrl) };
        }),
        catchError((error) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo cargar el enlace para crear tienda.')),
          ),
        ),
      );
  }

  createStoreInvitation(
    companyId: string,
    businessId?: string | null,
  ): Observable<StoreInvitation> {
    if (this.isMock()) {
      const id = this.mockNext('invitacion-tienda');
      const invitation: StoreInvitation = {
        id,
        businessId: businessId ?? 'negocio-demo',
        status: 'activa',
        expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        createdAt: new Date().toISOString(),
        url: `${environment.frontendUrl}/crear-tienda/token-${id}`,
        uses: 0,
      };
      this.mockStoreInvitation = invitation;
      return of({ ...invitation }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/tienda`, {
        ...(businessId ? { negocio_id: businessId } : {}),
      })
      .pipe(
        map((response) => {
          const invitation = adaptStoreInvitationFromBackend(response);
          if (!invitation) throw new Error('No se pudo interpretar el enlace para crear tienda.');
          return {
            ...invitation,
            url: normalizeInvitationUrl(invitation.url, environment.frontendUrl),
          };
        }),
        catchError((error) =>
          throwError(
            () =>
              new Error(toUserMessage(error, 'No se pudo generar el enlace para crear tienda.')),
          ),
        ),
      );
  }

  revokeStoreInvitation(companyId: string, invitationId: string): Observable<boolean> {
    if (this.isMock()) {
      if (this.mockStoreInvitation?.id === invitationId) this.mockStoreInvitation = null;
      return of(true).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/invitaciones/tienda/${encodeURIComponent(invitationId)}/revocar`,
        {},
      )
      .pipe(
        map(() => true),
        catchError((error) =>
          throwError(
            () =>
              new Error(toUserMessage(error, 'No se pudo revocar el enlace para crear tienda.')),
          ),
        ),
      );
  }

  getPublicStoreInvitation(token: string): Observable<PublicStoreInvitation> {
    if (this.isMock()) {
      return of({
        valid: true,
        companyName: 'Empresa Demo',
        businessName: 'Negocio Principal',
        expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .get<unknown>(`${this.incorporationsUrl}/tienda/${encodeURIComponent(token)}`)
      .pipe(
        map((response) => {
          const invitation = adaptPublicStoreInvitationFromBackend(response);
          if (!invitation) throw new Error('El enlace no es válido.');
          return invitation;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'El enlace no es válido o expiró.'))),
        ),
      );
  }

  acceptStoreInvitation(token: string, data: AcceptStoreInvitationData): Observable<AuthResponse> {
    if (this.isMock()) {
      return of({
        user: {
          id: 'vendedor-demo',
          email: data.email,
          name: data.name,
          role: 'vendedor',
          tenantId: 'empresa-demo',
          negocioId: 'negocio-demo',
        },
        token: 'mock-vendor-token',
        refreshToken: 'mock-vendor-refresh',
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(`${this.incorporationsUrl}/tienda/${encodeURIComponent(token)}/aceptar`, {
        correo: data.email,
        nombre: data.name,
        contrasena: data.password,
      })
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError((error) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo crear tu cuenta con este enlace.')),
          ),
        ),
      );
  }

  acceptExistingStoreInvitation(token: string): Observable<AuthResponse> {
    if (this.isMock()) {
      return of({
        user: {
          id: 'vendedor-demo',
          email: 'vendedor@demo.test',
          name: 'Vendedor Demo',
          role: 'vendedor',
          tenantId: 'empresa-demo',
          negocioId: 'negocio-demo',
        },
        token: 'mock-vendor-token',
        refreshToken: 'mock-vendor-refresh',
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .post<unknown>(
        `${this.incorporationsUrl}/tienda/${encodeURIComponent(token)}/aceptar-existente`,
        {},
      )
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError((error) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo aceptar el enlace con tu cuenta.')),
          ),
        ),
      );
  }
}
