import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { AuthStore } from '../../../auth/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import type { AcceptIncorporationData, IncorporationInvitation } from '../../models/personal.model';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import type { IncorporationState } from './incorporation.state';

const initialState: IncorporationState = {
  invitation: null,
  loading: true,
  accepting: false,
  accepted: false,
  error: null,
};

/**
 * Estado de la aceptación pública de una incorporación. El componente solo
 * consume señales; el servicio y la sesión viven en el store (`R-SO-8`).
 */
export const IncorporationStore = signalStore(
  withState(initialState),
  withMethods(
    (
      store,
      service = inject(CompanyPersonalService),
      auth = inject(AuthStore),
      notifications = inject(NotificationService),
    ) => ({
      load(token: string): Observable<IncorporationInvitation | null> {
        if (!token) {
          patchState(store, {
            invitation: null,
            loading: false,
            error: 'El enlace de incorporación no es válido.',
          });
          return of(null);
        }
        patchState(store, { invitation: null, loading: true, error: null });
        return service.getIncorporation(token).pipe(
          tap((invitation) => patchState(store, { invitation, loading: false, error: null })),
          catchError((error: Error) => {
            const message = error.message || 'La invitación no existe o ya expiró.';
            patchState(store, { invitation: null, loading: false, error: message });
            return of(null);
          }),
        );
      },

      accept(token: string, data: AcceptIncorporationData): Observable<boolean> {
        if (!token || store.accepting()) return of(false);
        patchState(store, { accepting: true, error: null });
        return service.acceptIncorporation(token, data).pipe(
          tap((response) => {
            auth.setSession(response);
            patchState(store, {
              accepting: false,
              accepted: true,
              error: null,
            });
            notifications.showSuccess('Tu cuenta está lista.');
          }),
          map(() => true),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo aceptar la incorporación.';
            patchState(store, { accepting: false, error: message });
            notifications.showError(message);
            return of(false);
          }),
        );
      },

      acceptExisting(token: string): Observable<boolean> {
        if (!token || store.accepting()) return of(false);
        patchState(store, { accepting: true, error: null });
        return service.acceptExistingIncorporation(token).pipe(
          tap((response) => {
            auth.setSession(response);
            patchState(store, {
              accepting: false,
              accepted: true,
              error: null,
            });
            notifications.showSuccess('Invitación aceptada con tu cuenta.');
          }),
          map(() => true),
          catchError((error: Error) => {
            const message = error.message || 'No se pudo aceptar la incorporación con tu cuenta.';
            patchState(store, { accepting: false, error: message });
            notifications.showError(message);
            return of(false);
          }),
        );
      },

      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
);
