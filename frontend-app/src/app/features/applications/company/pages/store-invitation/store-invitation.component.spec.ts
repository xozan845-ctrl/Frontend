import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import StoreInvitationComponent from './store-invitation.component';
import { AuthStore } from '../../../auth/public-api';
import { StoreInvitationStore } from '../../state/store-invitation/store-invitation.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { PublicStoreInvitation } from '../../models/personal.model';

const invitation: PublicStoreInvitation = {
  valid: true,
  companyName: 'Empresa Demo',
  businessName: 'Negocio Principal',
  expiresAt: '2027-01-06T10:00:00.000Z',
};

const createdStore = {
  id: 'tienda-1',
  companyId: 'e-1',
  ownerUserId: 'u-1',
  sellerId: 'u-1',
  name: 'Mi Tienda',
  description: 'Principal',
  createdAt: '2026-12-30T10:00:00.000Z',
};

describe('StoreInvitationComponent', () => {
  const invitationSignal = signal<PublicStoreInvitation | null>(invitation);
  const loading = signal(false);
  const accepting = signal(false);
  const accepted = signal(false);
  const savingStore = signal(false);
  const createdStoreSignal = signal<typeof createdStore | null>(null);
  const sessionRefreshed = signal(false);
  const error = signal<string | null>(null);
  const storeError = signal<string | null>(null);
  const store = {
    invitation: invitationSignal.asReadonly(),
    loading: loading.asReadonly(),
    accepting: accepting.asReadonly(),
    accepted: accepted.asReadonly(),
    savingStore: savingStore.asReadonly(),
    createdStore: createdStoreSignal.asReadonly(),
    sessionRefreshed: sessionRefreshed.asReadonly(),
    error: error.asReadonly(),
    storeError: storeError.asReadonly(),
    load: vi.fn(() => of(invitation)),
    accept: vi.fn(() => of(true)),
    acceptExisting: vi.fn(() => of(true)),
    createStore: vi.fn(() => of(createdStore)),
  };
  const auth = {
    isAuthenticated: vi.fn(() => false),
    user: signal<{ storeId?: string } | null>(null).asReadonly(),
  };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };

  const setup = async (token = 'token-1') => {
    await TestBed.configureTestingModule({
      imports: [StoreInvitationComponent],
      providers: [
        provideRouter([]),
        { provide: StoreInvitationStore, useValue: store },
        { provide: AuthStore, useValue: auth },
        { provide: SeoService, useValue: seo },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => token } } },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StoreInvitationComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    invitationSignal.set(invitation);
    loading.set(false);
    accepting.set(false);
    accepted.set(false);
    savingStore.set(false);
    createdStoreSignal.set(null);
    sessionRefreshed.set(false);
    error.set(null);
    storeError.set(null);
    auth.isAuthenticated.mockReturnValue(false);
    auth.user = signal<{ storeId?: string } | null>(null).asReadonly();
    TestBed.resetTestingModule();
  });

  it('debe mostrar el enlace y crear la cuenta', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Empresa Demo');
    expect(host.textContent).toContain('Negocio Principal');
    expect(host.querySelector('[data-testid="store-invitation-account-card"]')).not.toBeNull();

    fixture.componentInstance.accountForm.setValue({
      name: 'Vendedor Nuevo',
      email: 'vendedor@empresa.test',
      password: 'ClaveSegura2026!',
    });
    fixture.componentInstance.submitAccount();

    expect(store.accept).toHaveBeenCalledWith('token-1', {
      name: 'Vendedor Nuevo',
      email: 'vendedor@empresa.test',
      password: 'ClaveSegura2026!',
    });
  });

  it('debe enlazar al login con retorno al enlace', async () => {
    const fixture = await setup();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      '[data-testid="store-invitation-login-link"]',
    );
    expect(link).not.toBeNull();
    expect(decodeURIComponent(link?.getAttribute('href') ?? '')).toContain(
      'returnUrl=/crear-tienda/token-1',
    );
  });

  it('debe continuar con la cuenta autenticada', async () => {
    auth.isAuthenticated.mockReturnValue(true);
    const fixture = await setup();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[data-testid="store-invitation-continue"]',
    );
    expect(button).not.toBeNull();
    button?.click();
    expect(store.acceptExisting).toHaveBeenCalledWith('token-1');
  });

  it('debe crear la tienda cuando la invitación fue aceptada', async () => {
    accepted.set(true);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="store-invitation-store-card"]')).not.toBeNull();
    fixture.componentInstance.storeForm.setValue({
      name: 'Mi Tienda',
      description: 'Punto principal',
    });
    fixture.componentInstance.submitStore();

    expect(store.createStore).toHaveBeenCalledWith({
      name: 'Mi Tienda',
      description: 'Punto principal',
    });
  });

  it('debe navegar al workspace cuando la tienda se crea y renueva la sesión', async () => {
    accepted.set(true);
    const fixture = await setup();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    store.createStore.mockImplementationOnce(() => {
      createdStoreSignal.set(createdStore);
      sessionRefreshed.set(true);
      return of(createdStore);
    });

    fixture.componentInstance.storeForm.setValue({ name: 'Mi Tienda', description: '' });
    fixture.componentInstance.submitStore();

    expect(navigate).toHaveBeenCalledWith('/app/tienda/inicio');
  });

  it('debe mostrar la tienda creada y errores de validación', async () => {
    createdStoreSignal.set(createdStore);
    sessionRefreshed.set(true);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="store-invitation-created"]')).not.toBeNull();
    expect(host.textContent).toContain('Mi Tienda');
    expect(host.querySelector('[data-testid="store-invitation-go-workspace"]')).not.toBeNull();
  });

  it('debe mostrar el error del enlace y no aceptar formularios inválidos', async () => {
    invitationSignal.set(null);
    error.set('El enlace expiró.');
    const fixture = await setup();
    expect(
      fixture.nativeElement.querySelector('[data-testid="store-invitation-error"]'),
    ).not.toBeNull();

    error.set(null);
    accepted.set(true);
    fixture.componentInstance.storeForm.setValue({ name: 'x', description: '' });
    fixture.componentInstance.submitStore();
    expect(store.createStore).not.toHaveBeenCalled();
  });
});
