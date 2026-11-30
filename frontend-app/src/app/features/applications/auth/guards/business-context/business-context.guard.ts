import { inject, Injector } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';

export const businessContextGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const injector = inject(Injector);
  const router = inject(Router);
  if (!auth.isAuthenticated() && auth.refreshToken()) await auth.refreshTokenOnce();
  if (!auth.isAuthenticated())
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: '/crear-tienda' } });
  if (!auth.user()?.tenantId) return router.createUrlTree(['/crear-empresa']);
  const { BusinessContextStore } = await import('@domains/businesses/public-api');
  const context = injector.get(BusinessContextStore);
  return (await context.ensureContext()) || router.createUrlTree(['/app/contexto']);
};
