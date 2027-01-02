import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import AiScraperShellComponent from './ai-scraper-shell.component';

describe('AiScraperShellComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [AiScraperShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(AiScraperShellComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  };

  afterEach(() => vi.restoreAllMocks());

  it('debe renderizar la marca, la navegación y el outlet del módulo', async () => {
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('[data-testid="ai-scraper-home"]')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="ai-scraper-nav-chat"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('debe ocultar la barra al bajar y mostrarla al subir', async () => {
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const fixture = await setup();
    const header = fixture.nativeElement.querySelector(
      '[data-testid="ai-scraper-header"]',
    ) as HTMLElement;

    expect(header.classList.contains('header-hidden')).toBe(false);
    expect(header.hasAttribute('inert')).toBe(false);

    scrollY.mockReturnValue(320);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(header.classList.contains('header-hidden')).toBe(true);
    expect(header.hasAttribute('inert')).toBe(true);

    scrollY.mockReturnValue(160);
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(header.classList.contains('header-hidden')).toBe(false);
    expect(header.hasAttribute('inert')).toBe(false);
    expect(
      fixture.nativeElement.querySelector('[data-testid="ai-scraper-nav-chat"]'),
    ).not.toBeNull();
  });
});
