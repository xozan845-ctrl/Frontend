import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { normalizeInvitationUrl } from '../company-invitation/company-invitation.service';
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
  adaptRoleFromBackend,
  adaptRoleListFromBackend,
} from '../../adapters/personal/personal.adapter';
import { PERSONAL_PERMISSIONS } from '../../constants/personal-permissions.constants';
import type {
  AcceptIncorporationData,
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
      return of([
        {
          id: 'rol-demo',
          code: 'cajero',
          name: 'Cajero',
          description: 'Atención en caja',
          permissions: ['catalogo.leer', 'ordenes.leer'],
          businessId: null,
          active: true,
        },
      ]).pipe(delay(100));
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
      return of({
        id: `rol-${data.code}`,
        code: data.code,
        name: data.name,
        description: data.description ?? '',
        permissions: data.permissions,
        businessId: data.businessId ?? null,
        active: true,
      }).pipe(delay(100));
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
      return of({
        id: roleId,
        code: data.code ?? roleId,
        name: data.name ?? roleId,
        description: data.description ?? '',
        permissions: data.permissions ?? [],
        businessId: null,
        active: data.active ?? true,
      }).pipe(delay(100));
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
      return of([
        {
          id: 'puesto-demo',
          code: 'caja_1',
          name: 'Caja 1',
          type: 'operativo',
          storeId: null,
          businessId: null,
          active: true,
        },
      ]).pipe(delay(100));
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
      return of({
        id: `puesto-${data.code}`,
        code: data.code,
        name: data.name,
        type: data.type ?? 'operativo',
        storeId: data.storeId ?? null,
        businessId: data.businessId ?? null,
        active: true,
      }).pipe(delay(100));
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
      return of({
        id: positionId,
        code: data.code ?? positionId,
        name: data.name ?? positionId,
        type: data.type ?? 'operativo',
        storeId: data.storeId ?? null,
        businessId: null,
        active: data.active ?? true,
      }).pipe(delay(100));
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
      return of([]).pipe(delay(100));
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
      return of({
        id: `asignacion-${Date.now()}`,
        userId: data.userId,
        userName: 'Persona Demo',
        userEmail: 'persona@demo.test',
        roleId: data.roleId,
        roleCode: 'cajero',
        roleName: 'Cajero',
        storeId: data.storeId ?? null,
        storeName: null,
        positionId: data.positionId ?? null,
        positionName: null,
        businessId: data.businessId ?? null,
        status: 'activa',
        participationPercentage: data.participationPercentage ?? null,
        startAt: null,
        endAt: null,
      }).pipe(delay(100));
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
          ...(data.participationPercentage !== undefined && data.participationPercentage !== null
            ? { participacion_porcentaje: data.participationPercentage }
            : {}),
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
      return of({
        id: assignmentId,
        userId: 'staff-demo',
        userName: 'Persona Demo',
        userEmail: 'persona@demo.test',
        roleId: data.roleId ?? 'rol-demo',
        roleCode: 'vendedor',
        roleName: 'Vendedor',
        storeId: data.storeId ?? null,
        storeName: null,
        positionId: data.positionId ?? null,
        positionName: null,
        businessId: null,
        status: data.status ?? 'activa',
        participationPercentage: data.participationPercentage ?? null,
        startAt: null,
        endAt: null,
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.roleId !== undefined) body['rol_empresa_id'] = data.roleId;
    if (data.storeId !== undefined) body['tienda_id'] = data.storeId;
    if (data.positionId !== undefined) body['puesto_id'] = data.positionId;
    if (data.participationPercentage !== undefined) {
      body['participacion_porcentaje'] = data.participationPercentage;
    }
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
      return of([]).pipe(delay(100));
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
      return of({
        id: `invitacion-${Date.now()}`,
        email: data.email,
        name: data.name ?? '',
        type: data.type,
        roleId: data.roleId,
        roleName: 'Rol demo',
        storeId: data.storeId ?? null,
        positionId: data.positionId ?? null,
        businessId: data.businessId ?? null,
        status: 'pendiente',
        participationPercentage: data.participationPercentage ?? null,
        expiresAt: null,
        createdAt: null,
        url: `${environment.frontendUrl}/incorporacion/mock-token`,
      }).pipe(delay(100));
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
          rol_empresa_id: data.roleId,
          ...(data.storeId ? { tienda_id: data.storeId } : {}),
          ...(data.positionId ? { puesto_id: data.positionId } : {}),
          ...(data.businessId ? { negocio_id: data.businessId } : {}),
          ...(data.participationPercentage !== undefined && data.participationPercentage !== null
            ? { participacion_porcentaje: data.participationPercentage }
            : {}),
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
      return of({
        id: invitationId,
        email: 'nuevo@empresa.test',
        name: data.name ?? '',
        type: data.type ?? 'invitacion',
        roleId: data.roleId ?? 'rol-demo',
        roleName: 'Rol demo',
        storeId: data.storeId ?? null,
        positionId: data.positionId ?? null,
        businessId: null,
        status: 'pendiente',
        participationPercentage: data.participationPercentage ?? null,
        expiresAt: null,
        createdAt: null,
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    const body: Record<string, unknown> = {};
    if (data.name !== undefined) body['nombre'] = data.name;
    if (data.type !== undefined) body['tipo'] = data.type;
    if (data.roleId !== undefined) body['rol_empresa_id'] = data.roleId;
    if (data.storeId !== undefined) body['tienda_id'] = data.storeId;
    if (data.positionId !== undefined) body['puesto_id'] = data.positionId;
    if (data.participationPercentage !== undefined) {
      body['participacion_porcentaje'] = data.participationPercentage;
    }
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
    if (this.isMock()) return of(true).pipe(delay(100));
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
      return of({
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
        participationPercentage: null,
        expiresAt: null,
        createdAt: null,
        url: `${environment.frontendUrl}/incorporacion/mock-token`,
      }).pipe(delay(100));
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
        storeId: null,
        positionId: null,
        expiresAt: null,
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
}
