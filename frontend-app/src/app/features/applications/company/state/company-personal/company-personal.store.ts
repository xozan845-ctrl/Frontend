import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Observable, forkJoin, map, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore, isCompanyOwnerRole } from '@domains/session/public-api';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  CreateCompanyInvitationData,
  CreateCompanyPositionData,
  CreateCompanyRoleData,
} from '../../models/personal.model';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import type { CompanyPersonalState } from './company-personal.state';

const initialState: CompanyPersonalState = {
  roles: [],
  positions: [],
  assignments: [],
  invitations: [],
  lastInvitation: null,
  loading: false,
  saving: false,
  error: null,
  saveError: null,
};

/**
 * Estado de la página lazy de Personal: catálogo de roles, puestos,
 * asignaciones e invitaciones. La empresa activa se resuelve en el shell; las
 * mutaciones reciben el `companyId` y el negocio activo desde la página.
 */
export const CompanyPersonalStore = signalStore(
  withState(initialState),
  withComputed(() => {
    const auth = inject(AuthStore);
    return {
      canManage: computed(() => {
        const user = auth.user();
        return (
          !!user &&
          (isCompanyOwnerRole(user.role) || !!user.permissions?.includes('personal.gestionar'))
        );
      }),
    };
  }),
  withMethods(
    (
      store,
      service = inject(CompanyPersonalService),
      notifications = inject(NotificationService),
    ) => {
      const load = (companyId: string): Observable<void> => {
        patchState(store, { loading: true, error: null });
        return forkJoin([
          service.listRoles(companyId),
          service.listPositions(companyId),
          service.listAssignments(companyId),
          service.listInvitations(companyId),
        ]).pipe(
          tap(([roles, positions, assignments, invitations]) =>
            patchState(store, {
              roles,
              positions,
              assignments,
              invitations,
              loading: false,
              error: null,
            }),
          ),
          map(() => undefined),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo cargar el personal.';
            patchState(store, { loading: false, error: message });
            return of(undefined);
          }),
        );
      };

      const reloadRoles = (companyId: string): Observable<CompanyRole[]> =>
        service.listRoles(companyId);

      const reloadPositions = (companyId: string): Observable<CompanyPosition[]> =>
        service.listPositions(companyId);

      const reloadInvitations = (companyId: string): Observable<CompanyInvitation[]> =>
        service.listInvitations(companyId);

      const reloadAssignments = (companyId: string): Observable<CompanyAssignment[]> =>
        service.listAssignments(companyId);

      return {
        load,

        createRole(companyId: string, data: CreateCompanyRoleData): Observable<CompanyRole | null> {
          patchState(store, { saving: true, saveError: null });
          return service.createRole(companyId, data).pipe(
            switchMap((role) =>
              reloadRoles(companyId).pipe(
                tap((roles) => patchState(store, { roles })),
                map(() => role),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess(`Rol "${data.name}" creado.`);
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo crear el rol.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        toggleRole(
          companyId: string,
          roleId: string,
          active: boolean,
        ): Observable<CompanyRole | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updateRole(companyId, roleId, active).pipe(
            switchMap((role) =>
              reloadRoles(companyId).pipe(
                tap((roles) => patchState(store, { roles })),
                map(() => role),
              ),
            ),
            tap(() => patchState(store, { saving: false, saveError: null })),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar el rol.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        createPosition(
          companyId: string,
          data: CreateCompanyPositionData,
        ): Observable<CompanyPosition | null> {
          patchState(store, { saving: true, saveError: null });
          return service.createPosition(companyId, data).pipe(
            switchMap((position) =>
              reloadPositions(companyId).pipe(
                tap((positions) => patchState(store, { positions })),
                map(() => position),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess(`Puesto "${data.name}" creado.`);
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo crear el puesto.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        createInvitation(
          companyId: string,
          data: CreateCompanyInvitationData,
        ): Observable<CompanyInvitation | null> {
          patchState(store, { saving: true, saveError: null, lastInvitation: null });
          return service.createInvitation(companyId, data).pipe(
            switchMap((invitation) =>
              forkJoin([reloadInvitations(companyId), reloadAssignments(companyId)]).pipe(
                tap(([invitations, assignments]) =>
                  patchState(store, { invitations, assignments }),
                ),
                map(() => invitation),
              ),
            ),
            tap((invitation) => {
              patchState(store, {
                saving: false,
                saveError: null,
                lastInvitation: invitation,
              });
              notifications.showSuccess('Invitación creada. Comparte el enlace.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo crear la invitación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        revokeInvitation(companyId: string, invitationId: string): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.revokeInvitation(companyId, invitationId).pipe(
            switchMap(() =>
              reloadInvitations(companyId).pipe(
                tap((invitations) => patchState(store, { invitations })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Invitación revocada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo revocar la invitación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
            }),
          );
        },

        clearSaveError(): void {
          patchState(store, { saveError: null });
        },

        clearLastInvitation(): void {
          patchState(store, { lastInvitation: null });
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
