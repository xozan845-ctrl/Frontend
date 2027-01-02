import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, provideRouter } from '@angular/router';
import { HideOnScrollDirective } from './hide-on-scroll.directive';

@Component({ standalone: true, template: '' })
class BlankPageComponent {}

@Component({
  standalone: true,
  imports: [HideOnScrollDirective, RouterOutlet],
  template: `
    <header
      data-testid="scroll-host"
      [appHideOnScroll]="enabled()"
      [appHideOnScrollSuspended]="suspended()"
      (hiddenChange)="changes.push($event)"
    >
      <button type="button" data-testid="header-action">Acción</button>
    </header>
    <button type="button" data-testid="outside-action">Fuera</button>
    <div data-testid="inner-scroll" style="overflow: auto; height: 20px"></div>
    <router-outlet />
  `,
})
class HostComponent {
  readonly enabled = signal(true);
  readonly suspended = signal(false);
  readonly changes: boolean[] = [];
}

describe('HideOnScrollDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let scrollY: ReturnType<typeof vi.spyOn>;

  const createFixture = async (initialY = 0): Promise<ComponentFixture<HostComponent>> => {
    scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(initialY);
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        provideRouter([
          { path: 'a', component: BlankPageComponent },
          { path: 'b', component: BlankPageComponent },
        ]),
      ],
    }).compileComponents();
    const created = TestBed.createComponent(HostComponent);
    created.detectChanges();
    await created.whenStable();
    return created;
  };

  const host = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-testid="scroll-host"]',
    )!;

  const emitScroll = async (position: number): Promise<void> => {
    scrollY.mockReturnValue(position);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    fixture?.destroy();
    vi.restoreAllMocks();
  });

  it('debe mantenerse visible en el tope al iniciar', async () => {
    fixture = await createFixture(0);

    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);
  });

  it('debe ocultarse al iniciar cuando el scroll está restaurado', async () => {
    fixture = await createFixture(200);

    expect(host().classList.contains('header-hidden')).toBe(true);
    expect(host().getAttribute('inert')).toBe('');
  });

  it('debe ocultarse cuando el usuario baja', async () => {
    fixture = await createFixture(0);

    await emitScroll(320);

    expect(host().classList.contains('header-hidden')).toBe(true);
    expect(host().hasAttribute('inert')).toBe(true);
  });

  it('debe mostrarse cuando el usuario sube', async () => {
    fixture = await createFixture(320);
    expect(host().classList.contains('header-hidden')).toBe(true);

    await emitScroll(160);

    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);
  });

  it('debe mostrarse cuando el scroll vuelve al inicio', async () => {
    fixture = await createFixture(0);
    await emitScroll(400);

    await emitScroll(0);

    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);
  });

  it('debe ignorar variaciones mínimas de scroll', async () => {
    fixture = await createFixture(0);

    await emitScroll(1);
    expect(host().classList.contains('header-hidden')).toBe(false);

    await emitScroll(2);
    expect(host().classList.contains('header-hidden')).toBe(false);

    await emitScroll(3);
    expect(host().classList.contains('header-hidden')).toBe(true);
  });

  it('debe mantenerse visible ante posiciones negativas de scroll', async () => {
    fixture = await createFixture(0);

    await emitScroll(-48);

    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);
  });

  it('debe seguir la dirección en cambios consecutivos de scroll', async () => {
    fixture = await createFixture(0);

    await emitScroll(300);
    expect(host().classList.contains('header-hidden')).toBe(true);

    await emitScroll(100);
    expect(host().classList.contains('header-hidden')).toBe(false);

    await emitScroll(400);
    expect(host().classList.contains('header-hidden')).toBe(true);
  });

  it('debe desactivarse y reiniciar su referencia cuando se deshabilita', async () => {
    fixture = await createFixture(0);
    await emitScroll(300);
    expect(host().classList.contains('header-hidden')).toBe(true);

    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);

    await emitScroll(800);
    expect(host().classList.contains('header-hidden')).toBe(false);

    fixture.componentInstance.enabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host().classList.contains('header-hidden')).toBe(false);

    await emitScroll(900);
    expect(host().classList.contains('header-hidden')).toBe(true);
  });

  it('debe suspender el ocultamiento mientras el drawer está abierto', async () => {
    fixture = await createFixture(0);
    await emitScroll(300);
    expect(host().classList.contains('header-hidden')).toBe(true);

    fixture.componentInstance.suspended.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);

    await emitScroll(700);
    expect(host().classList.contains('header-hidden')).toBe(false);
  });

  it('debe restaurar el ocultamiento con nueva referencia al cerrar el drawer', async () => {
    fixture = await createFixture(0);
    fixture.componentInstance.suspended.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    await emitScroll(700);

    fixture.componentInstance.suspended.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host().classList.contains('header-hidden')).toBe(false);

    await emitScroll(800);
    expect(host().classList.contains('header-hidden')).toBe(true);
  });

  it('debe retirar el atributo inert cuando vuelve a mostrarse', async () => {
    fixture = await createFixture(0);
    await emitScroll(300);
    expect(host().getAttribute('inert')).toBe('');

    await emitScroll(100);

    expect(host().hasAttribute('inert')).toBe(false);
  });

  it('debe liberar el listener de scroll cuando se destruye', async () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    fixture = await createFixture(0);
    const scrollRegistration = add.mock.calls.find(([type]) => type === 'scroll');
    expect(scrollRegistration).toBeDefined();

    fixture.destroy();

    expect(remove).toHaveBeenCalledWith('scroll', scrollRegistration?.[1]);
  });

  it('debe emitir hiddenChange solo cuando cambia el estado efectivo', async () => {
    fixture = await createFixture(0);

    await emitScroll(100);
    await emitScroll(150);
    await emitScroll(50);
    await emitScroll(25);
    await emitScroll(0);
    await emitScroll(200);

    expect(fixture.componentInstance.changes).toEqual([true, false, true]);
  });

  it('debe ignorar el scroll de listas internas', async () => {
    fixture = await createFixture(0);
    scrollY.mockReturnValue(500);

    const inner = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-testid="inner-scroll"]',
    )!;
    inner.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host().classList.contains('header-hidden')).toBe(false);
  });

  it('debe conservar el foco de controles externos al ocultarse', async () => {
    fixture = await createFixture(0);
    const outside = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[data-testid="outside-action"]',
    )!;
    outside.focus();
    expect(document.activeElement).toBe(outside);

    await emitScroll(400);

    expect(document.activeElement).toBe(outside);
    expect(host().classList.contains('header-hidden')).toBe(true);
    expect(host().hasAttribute('inert')).toBe(true);
  });

  it('debe mantener visible el host mientras un control interno tiene el foco', async () => {
    fixture = await createFixture(0);
    const action = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[data-testid="header-action"]',
    )!;
    action.focus();
    expect(document.activeElement).toBe(action);

    await emitScroll(400);

    expect(document.activeElement).toBe(action);
    expect(host().classList.contains('header-hidden')).toBe(false);
    expect(host().hasAttribute('inert')).toBe(false);

    action.blur();
    await emitScroll(600);
    expect(host().classList.contains('header-hidden')).toBe(true);
  });

  it('debe mostrarse de nuevo al navegar a otra ruta', async () => {
    fixture = await createFixture(0);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/a');
    await fixture.whenStable();
    await emitScroll(400);
    expect(host().classList.contains('header-hidden')).toBe(true);

    await router.navigateByUrl('/b');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host().classList.contains('header-hidden')).toBe(false);
  });
});
