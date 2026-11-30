import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';

/** La raíz pertenece al producto; el storefront conserva su URL pública. */
export const appEntryGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  if (!auth.isAuthenticated() && auth.refreshToken()) await auth.refreshTokenOnce();
  return router.createUrlTree([auth.isAuthenticated() ? '/app' : '/login']);
};
