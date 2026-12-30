import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { Observable, from, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { AuthStore } from '../../../auth/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  COMPANY_PORTAL_REPOSITORY,
  type CompanyPortalRepository,
  type CompanyStore,
  type CreateCompanyStoreData,
} from '@domains/company-sales/public-api';
import type { AcceptStoreInvitationData, PublicStoreInvitation } from '../../models/personal.model';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import type { StoreInvitationState } from './store-invitation.state';

const initialState: StoreInvitationState = {
  invitation: null,
  loading: true,
  accepting: false,
  accepted: false,
  savingStore: false,
  createdStore: null,
  sessionRefreshed: false,
  error: null,
  storeError: null,
};

/**
 * Estado del enlace público para crear una tienda (`/crear-tienda/:token`):
 * valida el token, acepta la invitación creando cuenta o reutilizando la
 * sesión existente, y crea la tienda con el repositorio del portal de empresa.
 */
export const StoreInvitationStore = signalStore(
  withState(initialState),
  withMethods(
    (
      store,
      service = inject(CompanyPersonalService),
      auth = inject(AuthStore),
      portal = inject(COMPANY_PORTAL_REPOSITORY) as CompanyPortalRepository,
      notifications = inject(NotificationService),
    ) => ({
      load(token: string): Observable<PublicStoreInvitation | null> {
        if (!token) {
          patchState(store, {
            invitation: null,
            loading: false,
            accepted: false,
            createdStore: null,
            sessionRefreshed: false,
            error: 'El enlace para crear tienda no es válido.',
          });
          return of(null);
        }
        patchState(store, {
          invitation: null,
          loading: true,
          accepted: false,
          createdStore: null,
          sessionRefreshed: false,
          storeError: null,
          error: null,
        });
        return service.getPublicStoreInvitation(token).pipe(
          tap((invitation) => patchState(store, { invitation, loading: false, error: null })),
          catchError((error: Error) => {
            const message = error.message || 'El enlace no es válido o expiró.';
            patchState(store, { invitation: null, loading: false, error: message });
            return of(null);
          }),
        );
      },

      accept(token: string, data: AcceptStoreInvitationData): Observable<boolean> {
        if (!token || store.accepting()) return of(false);
        patchState(store, { accepting: true, error: null });
        return service.acceptStoreInvitation(token, data).pipe(
          tap((response) => {
            auth.setSession(response);
            patchState(store, {
              accepting: false,
              accepted: true,
              error: null,
            });
            notifications.showSuccess('Tu cuenta está lista. Ahora crea tu tienda.');
          }),
          map(() => true),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo crear tu cuenta con este enlace.';
            patchState(store, { accepting: false, error: message });
            notifications.showError(message);
            return of(false);
          }),
        );
      },

      acceptExisting(token: string): Observable<boolean> {
        if (!token || store.accepting()) return of(false);
        patchState(store, { accepting: true, error: null });
        return service.acceptExistingStoreInvitation(token).pipe(
          tap((response) => {
            auth.setSession(response);
            patchState(store, { accepting: false, accepted: true, error: null });
          }),
          map(() => true),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo aceptar el enlace con tu cuenta.';
            patchState(store, { accepting: false, error: message });
            notifications.showError(message);
            return of(false);
          }),
        );
      },

      createStore(data: CreateCompanyStoreData): Observable<CompanyStore | null> {
        if (store.savingStore()) return of(null);
        patchState(store, { savingStore: true, storeError: null });
        return portal.createStore(data).pipe(
          switchMap((created) =>
            from(auth.refreshTokenOnce()).pipe(map((refreshed) => ({ created, refreshed }))),
          ),
          tap(({ created, refreshed }) => {
            patchState(store, {
              savingStore: false,
              storeError: null,
              createdStore: created,
              sessionRefreshed: refreshed,
            });
            notifications.showSuccess(`Tienda "${created.name}" creada.`);
          }),
          map(({ created }) => created),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo crear la tienda.';
            patchState(store, { savingStore: false, storeError: message });
            notifications.showError(message);
            return of(null);
          }),
        );
      },

      clearError(): void {
        patchState(store, { error: null, storeError: null });
      },
    }),
  ),
);
