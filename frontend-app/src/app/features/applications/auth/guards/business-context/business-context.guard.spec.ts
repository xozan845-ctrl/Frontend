import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import { BusinessContextStore } from '@domains/businesses/public-api';
import { businessContextGuard } from './business-context.guard';
describe('businessContextGuard', () => {
  it('debe pedir empresa antes de crear una tienda cuando falta el tenant', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: { isAuthenticated: () => true, user: () => ({ id: 'u' }) },
        },
        { provide: BusinessContextStore, useValue: { ensureContext: vi.fn() } },
      ],
    });
    const result = await TestBed.runInInjectionContext(() =>
      businessContextGuard({} as never, {} as never),
    );
    expect(TestBed.inject(Router).serializeUrl(result as ReturnType<Router['createUrlTree']>)).toBe(
      '/crear-empresa',
    );
  });
});
