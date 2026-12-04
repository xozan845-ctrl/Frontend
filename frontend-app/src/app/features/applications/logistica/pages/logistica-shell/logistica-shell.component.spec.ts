import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { WorkspaceNavigationStore } from '@domains/workspace-navigation/public-api';
import LogisticaShellComponent from './logistica-shell.component';

describe('LogisticaShellComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [LogisticaShellComponent],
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
            logisticsGroups: signal([]),
            logisticsBasePath: signal('/app/logistica'),
            setLogisticsBasePath: vi.fn(),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LogisticaShellComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe abrir el drawer móvil con el botón y cerrarlo con Escape (R-UX-2, R-AC-3)', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector(
      '[data-testid="logistica-sidebar-toggle"]',
    ) as HTMLButtonElement;

    expect(fixture.componentInstance.isSidebarOpen()).toBe(false);

    toggle.click();
    expect(fixture.componentInstance.isSidebarOpen()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(fixture.componentInstance.isSidebarOpen()).toBe(false);
  });
});
