import {
  DestroyRef,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

/** Tolerancia al tope para absorber el redondeo del navegador. */
const SCROLL_TOP_TOLERANCE = 1;

/** Cambio mínimo de posición que marca una dirección de scroll intencional. */
const SCROLL_DIRECTION_DELTA = 2;

/**
 * Oculta su host direccionalmente al bajar y lo muestra al subir o volver al
 * tope (`R-UX-2`, `R-AC-6`, `R-SH-3`).
 *
 * No desmonta el elemento: añade `header-hidden` (transformación, opacidad y
 * visibilidad compartidas en `src/styles.css`) e `inert` para retirarlo del
 * orden de tabulación y de la captura de clics. El listener es pasivo y se
 * libera con `DestroyRef` (`R-AR-10`, `R-AR-15`).
 */
@Directive({
  selector: '[appHideOnScroll]',
  standalone: true,
  host: {
    '[class.hide-on-scroll]': 'true',
    '[class.header-hidden]': 'hidden()',
    '[attr.inert]': "hidden() ? '' : null",
  },
})
export class HideOnScrollDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router, { optional: true });

  /** `false` desactiva por completo el ocultamiento direccional. */
  readonly enabled = input(true, {
    alias: 'appHideOnScroll',
    transform: booleanAttribute,
  });

  /** `true` suspende el ocultamiento (p. ej. drawer móvil abierto) y muestra el host. */
  readonly suspended = input(false, {
    alias: 'appHideOnScrollSuspended',
    transform: booleanAttribute,
  });

  /** Emite solo cuando cambia el estado efectivo de visibilidad. */
  readonly hiddenChange = output<boolean>();

  private readonly scrollHidden = signal(this.readScrollY() > SCROLL_TOP_TOLERANCE);

  readonly hidden = computed(() => this.active() && this.scrollHidden());

  private readonly active = computed(() => this.enabled() && !this.suspended());

  private lastScrollY = this.readScrollY();
  private wasActive = true;
  private lastEmittedHidden = false;

  private readonly syncActive = effect(() => {
    if (!this.active()) {
      this.lastScrollY = this.readScrollY();
      this.scrollHidden.set(false);
      this.wasActive = false;
      return;
    }
    if (!this.wasActive) {
      this.lastScrollY = this.readScrollY();
      this.scrollHidden.set(false);
      this.wasActive = true;
    }
  });

  private readonly publishHidden = effect(() => {
    const hidden = this.hidden();
    if (hidden === this.lastEmittedHidden) return;
    this.lastEmittedHidden = hidden;
    this.hiddenChange.emit(hidden);
  });

  private readonly onWindowScroll = (): void => this.scroll();

  private readonly listenScroll = this.attachScrollListener();

  private readonly resetOnNavigation = this.router?.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe(() => this.reset());

  /**
   * Depende de la posición actual e intención del scroll. Ignora el scroll de
   * elementos internos porque solo escucha el evento de `window`.
   */
  scroll(): void {
    if (!this.active()) {
      this.lastScrollY = this.readScrollY();
      return;
    }

    const currentY = this.readScrollY();
    if (currentY <= SCROLL_TOP_TOLERANCE) {
      this.lastScrollY = currentY;
      this.setHidden(false);
      return;
    }

    const delta = currentY - this.lastScrollY;
    if (Math.abs(delta) < SCROLL_DIRECTION_DELTA) return;

    this.lastScrollY = currentY;
    this.setHidden(delta > 0);
  }

  /** Vuelve a mostrar el host y reinicia la referencia de dirección. */
  reset(): void {
    this.lastScrollY = this.readScrollY();
    this.setHidden(false);
  }

  private attachScrollListener(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('scroll', this.onWindowScroll, { passive: true });
    this.destroyRef.onDestroy(() => window.removeEventListener('scroll', this.onWindowScroll));
  }

  private setHidden(hidden: boolean): void {
    // No ocultar controles con el foco: aplicar `inert` los sacaría del foco
    // y dejaría al usuario sin su control visible.
    if (hidden && this.containsVisibleFocus()) {
      this.scrollHidden.set(false);
      return;
    }
    this.scrollHidden.set(hidden);
  }

  private containsVisibleFocus(): boolean {
    const activeElement = this.host.nativeElement.ownerDocument?.activeElement;
    return (
      activeElement?.matches(':focus-visible') === true &&
      this.host.nativeElement.contains(activeElement)
    );
  }

  private readScrollY(): number {
    return typeof window !== 'undefined' ? Math.max(0, window.scrollY) : 0;
  }
}
