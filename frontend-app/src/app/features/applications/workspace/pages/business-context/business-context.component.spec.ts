import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { AuthStore } from '@domains/session/public-api';
import { BusinessContextStore } from '@domains/businesses/public-api';
import { WorkspaceNavigationStore } from '../../state/workspace-navigation/workspace-navigation.store';
import BusinessContextComponent from './business-context.component';

describe('BusinessContextComponent', () => {
  it('debe mostrar un error recuperable cuando no puede cargar el contrato', () => {
    TestBed.configureTestingModule({
      imports: [BusinessContextComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: { isAuthenticated: () => true, isCompanyOwner: () => false },
        },
        {
          provide: BusinessContextStore,
          useValue: {
            loadBusinesses: vi.fn(),
            ready: () => false,
            availableBusinesses: () => [],
            loading: () => false,
            error: () => 'No disponible',
            activeBusiness: () => null,
          },
        },
        {
          provide: WorkspaceNavigationStore,
          useValue: { entryRoute: () => null, availableModules: signal([]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(BusinessContextComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'No disponible',
    );
  });
});
