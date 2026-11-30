import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
} from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import { appEntryGuard } from './app-entry.guard';

describe('app entry guard', () => {
  it.each([false, true])(
    'debe entrar al producto según la sesión autenticada: %s',
    async (authenticated) => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          {
            provide: AuthStore,
            useValue: { isAuthenticated: () => authenticated, refreshToken: () => null },
          },
        ],
      });
      const result = await TestBed.runInInjectionContext(() =>
        appEntryGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      );
      expect(
        TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>),
      ).toBe(authenticated ? '/app' : '/login');
    },
  );
});
