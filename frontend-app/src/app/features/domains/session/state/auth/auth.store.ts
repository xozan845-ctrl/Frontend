import { inject, effect } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  withComputed,
  patchState,
  withHooks,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, firstValueFrom, pipe, Observable } from 'rxjs';
import { switchMap, tap, catchError } from 'rxjs/operators';
import {
  CreateUserData,
  LinkPersonalData,
  LoginCredentials,
  RegisterData,
  User,
  isCompanyOwnerRole,
  isSellerRole,
  sessionContextKey,
} from '../../models/auth.model';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { AUTH_REPOSITORY } from '../../repositories/auth.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import type { AuthState } from './auth.state';

const initialState: AuthState = {
  verificationEmail: null,
  user: null,
  token: null,
  refreshToken: null,
  loading: false,
  error: null,
};

const REFRESH_STORAGE_KEY = 'ecom_refresh_token';
// Clave heredada (versiones previas guardaban el access token en localStorage).
const LEGACY_AUTH_STORAGE_KEY = 'ecom_auth_data';

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ user, token }) => ({
    isAuthenticated: () => !!token() && !!user(),
    /** Sesión de vendedor/empresario (`R-ST-3`). */
    isSeller: () => isSellerRole(user()?.role),
    /** Rol propietario de empresa para navegación contextual (`R-ST-3`). */
    isCompanyOwner: () => isCompanyOwnerRole(user()?.role),
    /** Empresa activa disponible para el usuario autenticado (`R-ST-3`). */
    hasActiveCompany: () => isCompanyOwnerRole(user()?.role) && !!user()?.tenantId,
  })),
  withMethods(
    (
      store,
      authService = inject(AUTH_REPOSITORY),
      notificationService = inject(NotificationService),
      isolation = inject(ContextIsolationService),
    ) => {
      // Deduplica renovaciones concurrentes disparadas por 401 (R-SE-1).
      let refreshInFlight: Promise<boolean> | null = null;

      return {
        login: rxMethod<LoginCredentials>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap((credentials) =>
              authService.login(credentials).pipe(
                tap((response) => {
                  isolation.enterContext(sessionContextKey(response.user));
                  patchState(store, {
                    user: response.user,
                    token: response.token ?? null,
                    refreshToken: response.refreshToken ?? null,
                    loading: false,
                  });
                  notificationService.showSuccess(`¡Bienvenido, ${response.user.name}!`);
                }),
                catchError((err: Error) => {
                  const message = err.message || 'Error al iniciar sesión';
                  patchState(store, { error: message, loading: false });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),
        register: rxMethod<RegisterData>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap((userData) =>
              authService.register(userData).pipe(
                tap((response) => {
                  if (response.verificationRequired) {
                    isolation.enterContext(null);
                    patchState(store, {
                      user: null,
                      token: null,
                      refreshToken: null,
                      loading: false,
                      error: null,
                      verificationEmail: response.user.email,
                    });
                    notificationService.showInfo(
                      'Revisa tu correo para verificar la cuenta antes de iniciar sesión.',
                    );
                    return;
                  }
                  isolation.enterContext(sessionContextKey(response.user));
                  patchState(store, {
                    user: response.user,
                    token: response.token ?? null,
                    refreshToken: response.refreshToken ?? null,
                    loading: false,
                  });
                  notificationService.showSuccess(
                    `¡Cuenta creada exitosamente! Bienvenido, ${response.user.name}`,
                  );
                }),
                catchError((err: Error) => {
                  const message = err.message || 'Error al registrarse';
                  patchState(store, { error: message, loading: false });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),
        logout: rxMethod<void>(
          pipe(
            switchMap(() => {
              const refresh = store.refreshToken();
              const access = store.token();
              isolation.enterContext(null);
              patchState(store, {
                user: null,
                token: null,
                refreshToken: null,
                loading: true,
                error: null,
              });
              return authService.logout(refresh ?? undefined, access ?? undefined).pipe(
                tap(() => {
                  patchState(store, {
                    user: null,
                    token: null,
                    refreshToken: null,
                    loading: false,
                  });
                  notificationService.showInfo('Sesión cerrada correctamente');
                }),
                catchError((err: Error) => {
                  patchState(store, {
                    user: null,
                    token: null,
                    refreshToken: null,
                    loading: false,
                    error: err.message || 'Error al cerrar sesión',
                  });
                  return EMPTY;
                }),
              );
            }),
          ),
        ),
        clearError() {
          patchState(store, { error: null });
        },
        /** Activa el tenant logístico recién creado en la sesión local. */
        setLogisticsCompanyContext(companyId: string, role: 'owner' | 'member' = 'owner'): void {
          const user = store.user();
          if (!user) return;
          patchState(store, {
            user: {
              ...user,
              logisticsCompanyId: companyId,
              logisticsCompanyRole: role,
              logisticsOwnership: 'logistics_company',
            },
          });
        },
        /** Limpia la sesión local sin llamar al backend (p. ej. tras cambiar contraseña). */
        clearSession(): void {
          isolation.enterContext(null);
          patchState(store, { user: null, token: null, refreshToken: null, error: null });
        },
        /** Instala una sesión entregada por un flujo público, como una invitación aceptada. */
        setSession(response: { user: User; token?: string; refreshToken?: string }): void {
          isolation.enterContext(sessionContextKey(response.user));
          patchState(store, {
            user: response.user,
            token: response.token ?? null,
            refreshToken: response.refreshToken ?? null,
            loading: false,
            error: null,
          });
        },
        /**
         * Renueva la sesión una vez y devuelve si quedó autenticada (sin tocar
         * `loading`). La usa el interceptor ante un 401 (R-SE-1).
         */
        refreshTokenOnce(): Promise<boolean> {
          if (refreshInFlight) return refreshInFlight;
          const refreshToken = store.refreshToken();
          const accessToken = store.token();
          if (!refreshToken) return Promise.resolve(false);

          refreshInFlight = firstValueFrom(authService.refresh(refreshToken))
            .then((response) => {
              // Una renovación anterior no puede reinstalar la sesión tras
              // logout, login o un cambio de negocio autorizado.
              if (store.refreshToken() !== refreshToken || store.token() !== accessToken) {
                return store.isAuthenticated();
              }
              isolation.enterContext(sessionContextKey(response.user));
              patchState(store, {
                user: response.user,
                token: response.token ?? null,
                refreshToken: response.refreshToken ?? refreshToken,
                error: null,
              });
              return Boolean(response.token);
            })
            .catch((err: Error) => {
              if (store.refreshToken() !== refreshToken || store.token() !== accessToken) {
                return store.isAuthenticated();
              }
              isolation.enterContext(null);
              patchState(store, {
                user: null,
                token: null,
                refreshToken: null,
                error: err?.message || 'La sesión expiró',
              });
              return false;
            })
            .finally(() => {
              refreshInFlight = null;
            });
          return refreshInFlight;
        },
        /** Perfil autoritativo de la sesión (`GET /auth/me`). */
        me(): Observable<User> {
          return authService.me();
        },
        /** Solicita el restablecimiento de contraseña por correo. */
        requestPasswordReset(email: string): Observable<boolean> {
          return authService.resetPassword(email);
        },
        /** Cambia la contraseña de la sesión actual. */
        changePassword(currentPassword: string, newPassword: string): Observable<boolean> {
          return authService.changePassword(currentPassword, newPassword);
        },
        /** Alta administrativa de usuario (solo admin, `POST /auth/crear-usuario`). */
        createUser(userData: CreateUserData): Observable<User> {
          return authService.createUser(userData);
        },
        /** Vincula la ficha de personal del usuario autenticado (`POST /auth/vincular-personal`). */
        linkPersonal(data: LinkPersonalData): Observable<boolean> {
          return authService.linkPersonal(data);
        },
      };
    },
  ),
  withHooks({
    onInit(store) {
      try {
        // Purga cualquier access token persistido por versiones anteriores (R-SE-1).
        localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);

        // Restaura la sesión renovando con el refresh token persistido.
        const storedRefresh = sessionStorage.getItem(REFRESH_STORAGE_KEY);
        if (storedRefresh) {
          patchState(store, { refreshToken: storedRefresh });
          // Diferido: no dispares HTTP durante la construcción del store, o el
          // authInterceptor re-inyectaría AuthStore y habría dependencia
          // circular (NG0200). El primer guard también lo restaurará.
          queueMicrotask(() => void store.refreshTokenOnce());
        }
      } catch (e) {
        console.error('Failed to restore auth session', e);
      }

      // Sincroniza únicamente el refresh token con sessionStorage (R-SE-1).
      effect(() => {
        const refreshToken = store.refreshToken();
        try {
          if (refreshToken) {
            sessionStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
          } else {
            sessionStorage.removeItem(REFRESH_STORAGE_KEY);
          }
        } catch (e) {
          console.error('Failed to persist refresh token', e);
        }
      });
    },
  }),
);
