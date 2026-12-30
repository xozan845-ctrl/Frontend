import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Observable, forkJoin, map, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore, isCompanyOwnerRole } from '@domains/session/public-api';
import { PERSONAL_PERMISSIONS } from '../../constants/personal-permissions.constants';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyMemberOption,
  CompanyPosition,
  CompanyRole,
  CreateCompanyAssignmentData,
  CreateCompanyInvitationData,
  CreateCompanyPositionData,
  CreateCompanyRoleData,
  TransferCompanyAssignmentData,
  UpdateCompanyAssignmentData,
  UpdateCompanyInvitationData,
  StoreInvitation,
  UpdateCompanyPositionData,
  UpdateCompanyRoleData,
} from '../../models/personal.model';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import type { CompanyPersonalState } from './company-personal.state';

const initialState: CompanyPersonalState = {
  permissions: [],
  roles: [],
  positions: [],
  assignments: [],
  invitations: [],
  lastInvitation: null,
  storeInvitation: null,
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
  withComputed((store) => {
    const auth = inject(AuthStore);
    return {
      canManage: computed(() => {
        const user = auth.user();
        return (
          !!user &&
          (isCompanyOwnerRole(user.role) || !!user.permissions?.includes('personal.gestionar'))
        );
      }),
      currentUserId: computed(() => String(auth.user()?.id ?? '')),
      activeAssignments: computed(() =>
        store.assignments().filter((assignment) => assignment.status !== 'finalizada'),
      ),
      historyAssignments: computed(() =>
        store.assignments().filter((assignment) => assignment.status === 'finalizada'),
      ),
      memberOptions: computed<CompanyMemberOption[]>(() => {
        const members = new Map<string, CompanyMemberOption>();
        for (const assignment of store.assignments()) {
          if (assignment.status === 'finalizada' || !assignment.userId) continue;
          if (!members.has(assignment.userId)) {
            members.set(assignment.userId, {
              userId: assignment.userId,
              name: assignment.userName || assignment.userEmail || assignment.userId,
              email: assignment.userEmail,
            });
          }
        }
        return [...members.values()];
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
        const permissions$ =
          typeof service.listPermissions === 'function'
            ? service
                .listPermissions(companyId)
                .pipe(catchError(() => of([...PERSONAL_PERMISSIONS])))
            : of([...PERSONAL_PERMISSIONS]);
        return forkJoin([
          permissions$,
          service.listRoles(companyId),
          service.listPositions(companyId),
          service.listAssignments(companyId),
          service.listInvitations(companyId),
        ]).pipe(
          tap(([permissions, roles, positions, assignments, invitations]) =>
            patchState(store, {
              permissions,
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

        updateRole(
          companyId: string,
          roleId: string,
          data: UpdateCompanyRoleData,
        ): Observable<CompanyRole | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updateRole(companyId, roleId, data).pipe(
            switchMap((role) =>
              reloadRoles(companyId).pipe(
                tap((roles) => patchState(store, { roles })),
                map(() => role),
              ),
            ),
            tap((role) => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess(`Rol "${role.name}" actualizado.`);
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar el rol.';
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
          return service.updateRole(companyId, roleId, { active }).pipe(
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

        deleteRole(companyId: string, roleId: string): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.deleteRole(companyId, roleId).pipe(
            switchMap(() =>
              reloadRoles(companyId).pipe(
                tap((roles) => patchState(store, { roles })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Rol eliminado.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo eliminar el rol.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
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

        updatePosition(
          companyId: string,
          positionId: string,
          data: UpdateCompanyPositionData,
        ): Observable<CompanyPosition | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updatePosition(companyId, positionId, data).pipe(
            switchMap((position) =>
              reloadPositions(companyId).pipe(
                tap((positions) => patchState(store, { positions })),
                map(() => position),
              ),
            ),
            tap((position) => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess(`Puesto "${position.name}" actualizado.`);
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar el puesto.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        deletePosition(companyId: string, positionId: string): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.deletePosition(companyId, positionId).pipe(
            switchMap(() =>
              reloadPositions(companyId).pipe(
                tap((positions) => patchState(store, { positions })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Puesto eliminado.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo eliminar el puesto.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
            }),
          );
        },

        createAssignment(
          companyId: string,
          data: CreateCompanyAssignmentData,
        ): Observable<CompanyAssignment | null> {
          patchState(store, { saving: true, saveError: null });
          return service.createAssignment(companyId, data).pipe(
            switchMap((assignment) =>
              reloadAssignments(companyId).pipe(
                tap((assignments) => patchState(store, { assignments })),
                map(() => assignment),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Asignación creada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo crear la asignación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        transferAssignment(
          companyId: string,
          userId: string,
          data: TransferCompanyAssignmentData,
        ): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.transferAssignment(companyId, userId, data).pipe(
            switchMap(() =>
              reloadAssignments(companyId).pipe(
                tap((assignments) => patchState(store, { assignments })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Asignación transferida.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo transferir la asignación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
            }),
          );
        },

        setAssignmentStatus(
          companyId: string,
          assignmentId: string,
          status: 'activa' | 'suspendida',
        ): Observable<CompanyAssignment | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updateAssignment(companyId, assignmentId, { status }).pipe(
            switchMap((assignment) =>
              reloadAssignments(companyId).pipe(
                tap((assignments) => patchState(store, { assignments })),
                map(() => assignment),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess(
                status === 'suspendida' ? 'Asignación suspendida.' : 'Asignación reactivada.',
              );
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar la asignación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        updateAssignment(
          companyId: string,
          assignmentId: string,
          data: UpdateCompanyAssignmentData,
        ): Observable<CompanyAssignment | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updateAssignment(companyId, assignmentId, data).pipe(
            switchMap((assignment) =>
              reloadAssignments(companyId).pipe(
                tap((assignments) => patchState(store, { assignments })),
                map(() => assignment),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Asignación actualizada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar la asignación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        deleteAssignment(companyId: string, assignmentId: string): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.deleteAssignment(companyId, assignmentId).pipe(
            switchMap(() =>
              reloadAssignments(companyId).pipe(
                tap((assignments) => patchState(store, { assignments })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Asignación finalizada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo finalizar la asignación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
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

        updateInvitation(
          companyId: string,
          invitationId: string,
          data: UpdateCompanyInvitationData,
        ): Observable<CompanyInvitation | null> {
          patchState(store, { saving: true, saveError: null });
          return service.updateInvitation(companyId, invitationId, data).pipe(
            switchMap((invitation) =>
              reloadInvitations(companyId).pipe(
                tap((invitations) => patchState(store, { invitations })),
                map(() => invitation),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Invitación actualizada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo actualizar la invitación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        deleteInvitation(companyId: string, invitationId: string): Observable<boolean> {
          patchState(store, { saving: true, saveError: null });
          return service.deleteInvitation(companyId, invitationId).pipe(
            switchMap(() =>
              reloadInvitations(companyId).pipe(
                tap((invitations) => patchState(store, { invitations })),
                map(() => true),
              ),
            ),
            tap(() => {
              patchState(store, { saving: false, saveError: null });
              notifications.showSuccess('Invitación eliminada.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo eliminar la invitación.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(false);
            }),
          );
        },

        resendInvitation(
          companyId: string,
          invitationId: string,
        ): Observable<CompanyInvitation | null> {
          patchState(store, { saving: true, saveError: null, lastInvitation: null });
          return service.resendInvitation(companyId, invitationId).pipe(
            switchMap((invitation) =>
              reloadInvitations(companyId).pipe(
                tap((invitations) => patchState(store, { invitations })),
                map(() => invitation),
              ),
            ),
            tap((invitation) => {
              patchState(store, {
                saving: false,
                saveError: null,
                lastInvitation: invitation,
              });
              notifications.showSuccess('Invitación reenviada. Comparte el enlace nuevo.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo reenviar la invitación.';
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

        loadStoreInvitation(
          companyId: string,
          businessId?: string | null,
        ): Observable<StoreInvitation | null> {
          return service.getStoreInvitation(companyId, businessId).pipe(
            tap((storeInvitation) => patchState(store, { storeInvitation })),
            catchError(() => {
              patchState(store, { storeInvitation: null });
              return of(null);
            }),
          );
        },

        createStoreInvitation(
          companyId: string,
          businessId?: string | null,
        ): Observable<StoreInvitation | null> {
          patchState(store, { saving: true, saveError: null });
          return service.createStoreInvitation(companyId, businessId).pipe(
            tap((storeInvitation) => {
              patchState(store, { saving: false, saveError: null, storeInvitation });
              notifications.showSuccess('Enlace para crear tienda generado. Compártelo.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo generar el enlace para crear tienda.';
              patchState(store, { saving: false, saveError: message });
              notifications.showError(message);
              return of(null);
            }),
          );
        },

        revokeStoreInvitation(companyId: string): Observable<boolean> {
          const current = store.storeInvitation();
          if (!current) return of(false);
          patchState(store, { saving: true, saveError: null });
          return service.revokeStoreInvitation(companyId, current.id).pipe(
            tap(() => {
              patchState(store, { saving: false, saveError: null, storeInvitation: null });
              notifications.showSuccess('Enlace para crear tienda revocado.');
            }),
            catchError((error: Error) => {
              const message = error.message || 'No se pudo revocar el enlace para crear tienda.';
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
