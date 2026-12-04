import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import AdminShellComponent from './admin-shell.component';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { WorkspaceNavigationStore } from '@domains/workspace-navigation/public-api';

describe('AdminShellComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [AdminShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: { user: () => null } },
        {
          provide: CapabilitiesStore,
          useValue: {
            ensureLoaded: vi.fn(() => Promise.resolve(true)),
            manifest: signal(null),
            reset: vi.fn(),
          },
        },
        {
          provide: WorkspaceNavigationStore,
          useValue: {
            platformGroups: signal([]),
            logisticsBasePath: signal('/app/logistica'),
            setLogisticsBasePath: vi.fn(),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(AdminShellComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe abrir el drawer móvil y cerrarlo con Escape', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector('[data-testid="admin-sidebar-toggle"]') as HTMLButtonElement;

    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
