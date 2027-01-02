import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import type { CapabilityModuleGroup } from '../../../core/workspace/models/capability-module.model';
import { WorkspaceShellComponent } from './workspace-shell.component';
import { WorkspaceSidebarComponent } from '../workspace-sidebar/workspace-sidebar.component';

const GROUPS: CapabilityModuleGroup[] = [
  {
    section: 'operacion',
    label: 'Operación',
    items: [
      {
        id: 'company.dashboard',
        label: 'Dashboard',
        icon: 'fa-solid fa-grid-2',
        link: '/app/empresa/inicio',
        testId: 'company-nav-inicio',
        workspace: 'company',
        section: 'operacion',
        permission: 'company:read',
        status: 'ready',
      },
    ],
  },
];

describe('WorkspaceShellComponent', () => {
  let activeFixture: ComponentFixture<WorkspaceShellComponent> | null = null;

  const setup = async (open = false) => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceShellComponent);
    fixture.componentRef.setInput('groups', GROUPS);
    fixture.componentRef.setInput('sidebarLabel', 'Navegación de la empresa');
    fixture.componentRef.setInput('toggleTestId', 'company-sidebar-toggle');
    fixture.componentRef.setInput('sidebarId', 'company-sidebar');
    fixture.componentRef.setInput('open', open);
    fixture.detectChanges();
    activeFixture = fixture;
    return fixture;
  };

  const mobileBar = (fixture: ComponentFixture<WorkspaceShellComponent>): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-testid="workspace-mobile-bar"]',
    )!;

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    activeFixture?.destroy();
    activeFixture = null;
    vi.restoreAllMocks();
  });

  it('debe montar el sidebar y el outlet', async () => {
    const fixture = await setup();

    expect(fixture.debugElement.query(By.directive(WorkspaceSidebarComponent))).toBeTruthy();
    expect(fixture.debugElement.query(By.css('router-outlet'))).toBeTruthy();
  });

  it('debe emitir openChange al abrir y cerrar con Escape', async () => {
    const fixture = await setup();
    const changes: boolean[] = [];
    fixture.componentInstance.openChange.subscribe((value) => changes.push(value));

    const toggle = fixture.nativeElement.querySelector(
      '[data-testid="company-sidebar-toggle"]',
    ) as HTMLButtonElement;
    toggle.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(changes).toEqual([true, false]);
  });

  it('debe cerrar el drawer al elegir un ítem', async () => {
    const fixture = await setup(true);
    const changes: boolean[] = [];
    const selected = vi.fn();
    fixture.componentInstance.openChange.subscribe((value) => changes.push(value));
    fixture.componentInstance.itemSelected.subscribe(selected);

    const sidebar = fixture.debugElement.query(By.directive(WorkspaceSidebarComponent))
      .componentInstance as WorkspaceSidebarComponent;
    sidebar.itemSelected.emit();

    expect(selected).toHaveBeenCalledOnce();
    expect(changes).toEqual([false]);
  });

  it('debe ocultar la barra móvil al bajar y mostrarla al subir', async () => {
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const fixture = await setup();
    const bar = mobileBar(fixture);

    scrollY.mockReturnValue(320);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(true);
    expect(bar.hasAttribute('inert')).toBe(true);

    scrollY.mockReturnValue(100);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(false);
    expect(bar.hasAttribute('inert')).toBe(false);
  });

  it('debe suspender el ocultamiento de la barra mientras el sidebar está abierto', async () => {
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const fixture = await setup();
    const bar = mobileBar(fixture);

    scrollY.mockReturnValue(300);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(true);

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(false);
    expect(bar.hasAttribute('inert')).toBe(false);

    scrollY.mockReturnValue(500);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(false);

    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(false);

    scrollY.mockReturnValue(700);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.classList.contains('header-hidden')).toBe(true);
  });

  it('debe conservar aria-expanded y aria-controls en la hamburguesa', async () => {
    const fixture = await setup(true);
    const toggle = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[data-testid="company-sidebar-toggle"]',
    )!;

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe('company-sidebar');
    expect(toggle.getAttribute('aria-label')).toBe('Navegación de la empresa');
  });

  it('debe publicar la altura real de la barra para compensar anclas', async () => {
    const fixture = await setup();
    const bar = mobileBar(fixture);
    const root = (fixture.nativeElement as HTMLElement).firstElementChild as HTMLElement;
    vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue({ height: 73 } as DOMRect);

    window.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(root.style.getPropertyValue('--workspace-sticky-header-height')).toBe('73px');
  });
});
