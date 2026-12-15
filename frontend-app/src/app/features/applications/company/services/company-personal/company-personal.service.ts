import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { normalizeInvitationUrl } from '../company-invitation/company-invitation.service';
import { adaptAuthResponseFromBackend, type AuthResponse } from '@domains/session/public-api';
import {
  adaptAssignmentListFromBackend,
  adaptIncorporationFromBackend,
  adaptInvitationFromBackend,
  adaptInvitationListFromBackend,
  adaptPositionFromBackend,
  adaptPositionListFromBackend,
  adaptRoleFromBackend,
  adaptRoleListFromBackend,
} from '../../adapters/personal/personal.adapter';
import type {
  AcceptIncorporationData,
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  CreateCompanyInvitationData,
  CreateCompanyPositionData,
  CreateCompanyRoleData,
  IncorporationInvitation,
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

  updateRole(companyId: string, roleId: string, active: boolean): Observable<CompanyRole> {
    if (this.isMock()) {
      return of({
        id: roleId,
        code: roleId,
        name: roleId,
        description: '',
        permissions: [],
        businessId: null,
        active,
      }).pipe(delay(100));
    }
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/roles/${encodeURIComponent(roleId)}`,
        { activo: active },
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
}
