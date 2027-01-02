import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { Header } from './header.component';
import { AUTH_REPOSITORY, AuthStore, type User } from '../../features/domains/session/public-api';
import {
  PRODUCT_REPOSITORY,
  REVIEW_REPOSITORY,
} from '../../features/domains/storefront/public-api';
import { CartStore, CartUiStore } from '../../features/applications/cart/public-api';
import { ProductStore } from '../../features/applications/shop/public-api';

const authRepoStub = {
  login: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  register: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  refresh: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  logout: () => of(true),
};

@Component({ standalone: true, template: '' })
class BlankPageComponent {}

const productRepoStub = { getStorefront: () => of({ store: null, products: [] }) };

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;

  // El store real expone señales (`R-ST-1`); el doble también para que el CD
  // reaccione a los cambios de rol (Angular 22 zoneless).
  const currentUser = signal<User | null>(null);
  const authStoreStub = {
    user: currentUser.asReadonly(),
    isAuthenticated: () => currentUser() !== null,
    logout: vi.fn(),
  };

  beforeEach(async () => {
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    currentUser.set(null);
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([{ path: 'tienda/:storeId/shop', component: BlankPageComponent }]),
        { provide: AUTH_REPOSITORY, useValue: authRepoStub },
        { provide: PRODUCT_REPOSITORY, useValue: productRepoStub },
        {
          provide: REVIEW_REPOSITORY,
          useValue: {
            listPublic: () => of({ items: [], total: 0, average: 0 }),
            create: () => of(null),
          },
        },
        { provide: AuthStore, useValue: authStoreStub },
        { provide: CartStore, useValue: { totalItems: () => 0 } },
        { provide: CartUiStore, useValue: { toggleSidebar: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove('dark');
  });

  // regression: header-scroll — oculta al bajar y reaparece al subir.
  it('oculta el header al bajar y lo muestra al subir', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const emitScroll = async (position: number) => {
      scrollY.mockReturnValue(position);
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    };

    expect(host.hasAttribute('inert')).toBe(false);

    await emitScroll(320);
    expect(host.classList.contains('header-hidden')).toBe(true);
    expect(host.hasAttribute('inert')).toBe(true);

    await emitScroll(160);
    expect(host.classList.contains('header-hidden')).toBe(false);
    expect(host.hasAttribute('inert')).toBe(false);

    await emitScroll(300);
    expect(host.classList.contains('header-hidden')).toBe(true);
    expect(host.hasAttribute('inert')).toBe(true);

    await emitScroll(0);
    expect(host.classList.contains('header-hidden')).toBe(false);
    expect(host.hasAttribute('inert')).toBe(false);
  });

  it('ignora micro variaciones de scroll y mantiene visible el tope', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    scrollY.mockReturnValue(1);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(host.hasAttribute('inert')).toBe(false);

    scrollY.mockReturnValue(2);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(host.classList.contains('header-hidden')).toBe(false);

    scrollY.mockReturnValue(3);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(host.classList.contains('header-hidden')).toBe(true);
  });

  it('tolera el redondeo de scroll en el límite superior', async () => {
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(1);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).hasAttribute('inert')).toBe(false);
    scrollY.mockRestore();
  });

  it('cierra el menú móvil al ocultar la cabecera', async () => {
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLButtonElement>('button[aria-label="Menú"]')!.click();
    await fixture.whenStable();
    expect(host.querySelector('[role="presentation"]')).not.toBeNull();

    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(100);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(host.querySelector('[role="presentation"]')).toBeNull();
    expect(component.isMobileMenuOpen()).toBe(false);
  });

  it('debe mantener el menú móvil cerrado fuera del árbol interactivo cuando inicia', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const trigger = host.querySelector<HTMLButtonElement>('button[aria-label="Menú"]')!;
    const panel = host.querySelector<HTMLElement>('#mobile-menu')!;

    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe('mobile-menu');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.getAttribute('aria-hidden')).toBe('true');
  });

  it('debe cerrar el menú móvil y devolver el foco al botón cuando se pulsa Escape', async () => {
    const host = fixture.nativeElement as HTMLElement;
    const trigger = host.querySelector<HTMLButtonElement>('button[aria-label="Menú"]')!;
    const panel = host.querySelector<HTMLElement>('#mobile-menu')!;

    trigger.click();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(panel.hasAttribute('aria-hidden')).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(component.isMobileMenuOpen()).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    expect(document.activeElement).toBe(trigger);
  });

  it('respeta una posición restaurada al crearse y vuelve a mostrarse al subir', async () => {
    fixture.destroy();
    const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(200);
    fixture = TestBed.createComponent(Header);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).hasAttribute('inert')).toBe(true);

    scrollY.mockReturnValue(100);
    window.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).hasAttribute('inert')).toBe(false);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it.each([false, true])('conserva el tema aplicado antes del bootstrap: dark=%s', async (dark) => {
    fixture.destroy();
    document.documentElement.classList.toggle('dark', dark);
    fixture = TestBed.createComponent(Header);
    await fixture.whenStable();
    expect(fixture.componentInstance.isDarkMode()).toBe(dark);
    expect(document.documentElement.classList.contains('dark')).toBe(dark);
  });

  it('alterna y guarda el tema claro y oscuro', () => {
    component.toggleTheme();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('ecom_theme')).toBe('dark');
    component.toggleTheme();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('ecom_theme')).toBe('light');
    localStorage.removeItem('ecom_theme');
  });

  it('expone un header con navegación principal semántica', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('header')).not.toBeNull();
    expect(element.querySelectorAll('header nav[aria-label="Navegación principal"]')).toHaveLength(
      2,
    );
  });

  it('no debe mezclar módulos internos en el header público sin sesión', async () => {
    currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="header-vendor-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-billing-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-logistica-link"]'))).toBeNull();
  });

  it('no debe mostrar módulos internos a un comprador', async () => {
    currentUser.set({ id: 2, name: 'Cami', email: 'c@c.com', role: 'comprador' });
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="header-vendor-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-billing-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-logistica-link"]'))).toBeNull();
  });

  it('mantiene el header público sin módulos internos con rol vendedor', async () => {
    currentUser.set({ id: 1, name: 'Vera', email: 'v@v.com', role: 'vendedor' });
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="header-vendor-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-billing-link"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="header-logistica-link"]'))).toBeNull();
  });

  it('debe mostrar la identidad de la tienda y ocultar Planes/IA en el storefront', async () => {
    const repo = TestBed.inject(PRODUCT_REPOSITORY);
    vi.spyOn(repo, 'getStorefront').mockReturnValue(
      of({
        store: {
          id: 'tienda-demo',
          vendorId: 'v-1',
          name: 'Tienda Demo',
          description: 'Desc',
          logoUrl: 'https://cdn.test/logo.png',
        },
        products: [],
      }),
    );
    await TestBed.inject(Router).navigateByUrl('/tienda/tienda-demo/shop');
    TestBed.inject(ProductStore).loadStore('tienda-demo');
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Tienda Demo');
    expect(host.querySelector('img[alt="Logo de Tienda Demo"]')).not.toBeNull();
    expect(host.textContent).toContain('Catálogo');
    expect(host.textContent).toContain('Favoritos');
    expect(host.textContent).not.toContain('Planes');
    expect(host.textContent).toContain('IA');
    expect(host.querySelector('input[placeholder^="Buscar productos"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Cambiar tema"]')).not.toBeNull();
  });

  it('muestra el acceso al panel de empresa para un empresario', () => {
    currentUser.set({
      id: 3,
      name: 'Eva',
      email: 'e@e.com',
      role: 'empresario',
      tenantId: 'company-1',
    });
    fixture.detectChanges();

    const link = fixture.debugElement.query(By.css('[data-testid="header-company-link"]'));
    expect(link).not.toBeNull();
    expect(link.nativeElement.textContent).toContain('Panel empresa');
    expect(component.homeLink()).toEqual(['/app/empresa/inicio']);
  });
});
