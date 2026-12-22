import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { App } from './app.component';
import { AUTH_REPOSITORY } from './features/domains/session/public-api';
import { PRODUCT_REPOSITORY, REVIEW_REPOSITORY } from './features/domains/storefront/public-api';
import { CartStore, CartUiStore } from './features/applications/cart/public-api';

@Component({ standalone: true, template: '' })
class StubPageComponent {}

const authRepoStub = {
  login: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  register: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  refresh: () => of({ user: { id: 1, email: 'a@a.com', name: 'A' }, token: 't' }),
  logout: () => of(true),
};

const productRepoStub = { getStorefront: () => of({ store: null, products: [] }) };

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: 'i/:token', component: StubPageComponent },
          { path: 'incorporacion/:token', component: StubPageComponent },
          { path: 'registro/vendedor', component: StubPageComponent },
          { path: 'crear-empresa', component: StubPageComponent },
          { path: 'crear-tienda', redirectTo: 'crear-empresa', pathMatch: 'full' },
          { path: 'login', component: StubPageComponent },
          { path: 'register', component: StubPageComponent },
          { path: 'login-extra', component: StubPageComponent },
          { path: 'register-extra', component: StubPageComponent },
          { path: 'crear-empresa-extra', component: StubPageComponent },
          { path: 'login/otra', component: StubPageComponent },
          { path: 'plans', component: StubPageComponent },
          { path: 'tienda/:storeId', component: StubPageComponent },
        ]),
        provideHttpClient(),
        { provide: AUTH_REPOSITORY, useValue: authRepoStub },
        { provide: PRODUCT_REPOSITORY, useValue: productRepoStub },
        {
          provide: REVIEW_REPOSITORY,
          useValue: {
            listPublic: () => of({ items: [], total: 0, average: 0 }),
            create: () => of(null),
          },
        },
        {
          provide: CartStore,
          useValue: {
            totalItems: () => 0,
            items: () => [],
            loading: () => false,
            error: () => null,
            totalPrice: () => 0,
            updateQuantity: vi.fn(),
            removeItem: vi.fn(),
            loadCart: vi.fn(),
          },
        },
        { provide: CartUiStore, useValue: { isSidebarOpen: () => false, toggleSidebar: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('debe esperar a que se resuelva la ruta antes de mostrar la cabecera y el pie', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.app-layout')).toBeTruthy();
    expect(compiled.querySelector('app-header, app-footer')).toBeNull();

    await TestBed.inject(Router).navigateByUrl('/plans');
    await fixture.whenStable();
    expect(compiled.querySelector('app-header')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
  });

  it('oculta el chrome del storefront en las invitaciones', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/i/token-demo');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).toBeNull();
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('oculta el chrome del storefront en la incorporación de personal', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/incorporacion/token-demo');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).toBeNull();
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe ocultar el footer cuando navega a crear-empresa con parámetros de landing', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/crear-empresa?vertical=retail&pack=pack_retail&intent=create');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe ocultar el footer cuando navega a login con returnUrl', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login?returnUrl=%2Fapp%2Ftienda%2Finicio');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe ocultar el footer cuando navega a register con parámetros', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/register?rol=seller&returnUrl=%2Fcrear-empresa');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe ocultar el footer cuando crear-tienda redirige a crear-empresa', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/crear-tienda');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/crear-empresa');
    expect(compiled.querySelector('app-header')).toBeNull();
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe ocultar el footer cuando carga directamente una ruta de acceso', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login?returnUrl=%2Fapp%2Ftienda%2Finicio');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
  });

  it('debe mostrar el footer cuando navega a una página pública', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/plans');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });

  it('debe ocultar el footer cuando navega de una página pública a login', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/plans');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).not.toBeNull();

    await router.navigateByUrl('/login');
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).toBeNull();
  });

  it('debe restaurar la cabecera y el pie cuando navega de login a una página pública', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-header')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).toBeNull();

    await router.navigateByUrl('/plans');
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-header')).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).not.toBeNull();
  });

  it('debe ocultar la cabecera y el pie cuando crear-empresa usa parámetros de matriz', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/crear-empresa;source=landing');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
    expect(compiled.querySelector('app-header')).toBeNull();
  });

  it('debe ocultar la cabecera y el pie cuando login usa parámetros de matriz', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login;source=landing');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
    expect(compiled.querySelector('app-header')).toBeNull();
  });

  it('debe ocultar la cabecera y el pie cuando register usa parámetros de matriz', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/register;source=landing');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).toBeNull();
    expect(compiled.querySelector('app-header')).toBeNull();
  });

  it('debe restaurar el footer cuando navega desde login con parámetros de matriz a plans', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login;source=landing');
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).toBeNull();

    await router.navigateByUrl('/plans');
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-footer')).not.toBeNull();
  });

  it('debe mostrar el footer cuando la ruta comparte prefijo con crear-empresa', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/crear-empresa-extra');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });

  it('debe mostrar el footer cuando la ruta comparte prefijo con login', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login-extra');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });

  it('debe mostrar el footer cuando la ruta comparte prefijo con register', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/register-extra');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });

  it('debe mostrar el footer cuando login es solo el primer segmento de otra ruta', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login/otra');
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).not.toBeNull();
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });
});
