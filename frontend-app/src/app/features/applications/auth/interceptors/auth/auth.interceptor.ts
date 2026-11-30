import { inject, Injector } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, from, switchMap, takeUntil, throwError } from 'rxjs';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { AuthStore } from '@domains/session/public-api';
import { environment } from '../../../../../../environments/environment';

/** Endpoints de auth donde un 401 es definitivo (no se reintenta). */
const NO_RETRY = /\/auth\/(?:login|registro|refresh|negocio-activo)(?:\/)?(?:[?#]|$)/;
const SESSION_TRANSITION =
  /\/auth\/(?:login|registro|refresh|negocio-activo|logout)(?:\/)?(?:[?#]|$)/;

// Evita dos llamadas de refresh aunque varios requests fallen en el mismo
// tick. AuthStore también deduplica su propia operación; esta barrera protege
// el interceptor ante dobles de test y ante stores alternativos (R-SE-1).
let refreshInFlight: Promise<boolean> | null = null;

function refreshSessionOnce(authStore: {
  refreshTokenOnce: () => Promise<boolean>;
}): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = authStore.refreshTokenOnce().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = environment.apiUrl.replace(/\/+$/, '');
  if (
    !base ||
    !(req.url === base || req.url.startsWith(`${base}/`) || req.url.startsWith(`${base}?`))
  )
    return next(req);
  const authStore = inject(AuthStore);
  const isolation = inject(ContextIsolationService);
  const injector = inject(Injector);
  const apiConfig = environment.apiConfig;

  const withAuth = (request: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> =>
    request.clone({
      headers:
        token && apiConfig?.authType !== 'cookie'
          ? request.headers.set('Authorization', `Bearer ${token}`)
          : request.headers,
      withCredentials: Boolean(apiConfig?.withCredentials || apiConfig?.authType === 'cookie'),
    });

  const response = next(withAuth(req, authStore.token())).pipe(
    catchError((error: HttpErrorResponse) => {
      const body: unknown = error.error;
      if (
        body &&
        typeof body === 'object' &&
        'codigo' in body &&
        body.codigo === 'CAPACIDAD_NO_ACTIVA' &&
        !/\/features(?:[?#]|$)/.test(req.url)
      ) {
        void import('@domains/businesses/public-api').then(({ BusinessContextStore }) =>
          injector.get(BusinessContextStore).reloadManifest(),
        );
      }
      // Ante 401 fuera de auth: renueva la sesión y reintenta una sola vez
      // (R-SE-1). El reintento también lleva el token renovado.
      if (error.status !== 401 || NO_RETRY.test(req.url)) {
        return throwError(() => error);
      }

      return from(refreshSessionOnce(authStore)).pipe(
        switchMap((renewed) => {
          if (renewed) return next(withAuth(req, authStore.token()));
          authStore.clearSession();
          return throwError(() => error);
        }),
      );
    }),
  );
  return SESSION_TRANSITION.test(req.url) ? response : response.pipe(takeUntil(isolation.changes));
};
