import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { StoreInvitationStore } from './store-invitation.store';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { AuthStore } from '../../../auth/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  COMPANY_PORTAL_REPOSITORY,
  type CompanyPortalRepository,
} from '@domains/company-sales/public-api';
import type { PublicStoreInvitation } from '../../models/personal.model';

const invitation: PublicStoreInvitation = {
  valid: true,
  companyName: 'Empresa Demo',
  businessName: 'Negocio Principal',
  expiresAt: '2027-01-06T10:00:00.000Z',
};

const session = {
  user: {
    id: 'u-vendedor',
    name: 'Vendedor',
    email: 'vendedor@empresa.test',
    role: 'vendedor',
    tenantId: 'e-1',
    negocioId: 'n-1',
  },
  token: 'token',
};

const createdStore = {
  id: 'tienda-1',
  companyId: 'e-1',
  ownerUserId: 'u-vendedor',
  sellerId: 'u-vendedor',
  name: 'Mi Tienda',
  description: 'Principal',
  createdAt: '2026-12-30T10:00:00.000Z',
};

describe('StoreInvitationStore', () => {
  const service = {
    getPublicStoreInvitation: vi.fn(() => of(invitation)),
    acceptStoreInvitation: vi.fn(() => of(session)),
    acceptExistingStoreInvitation: vi.fn(() => of(session)),
  };
  const auth = {
    setSession: vi.fn(),
    refreshTokenOnce: vi.fn(() => Promise.resolve(true)),
  };
  const portal: Partial<CompanyPortalRepository> = {
    createStore: vi.fn(() => of(createdStore)),
  };
  const notifications = { showSuccess: vi.fn(), showError: vi.fn() };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        StoreInvitationStore,
        { provide: CompanyPersonalService, useValue: service },
        { provide: AuthStore, useValue: auth },
        { provide: COMPANY_PORTAL_REPOSITORY, useValue: portal },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    return TestBed.inject(StoreInvitationStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    auth.refreshTokenOnce.mockResolvedValue(true);
    TestBed.resetTestingModule();
  });

  it('debe cargar un enlace válido y rechazar token vacío', async () => {
    const store = setup();

    expect(await firstValueFrom(store.load('token-1'))).toEqual(invitation);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();

    await firstValueFrom(store.load(''));
    expect(store.error()).toContain('no es válido');

    service.getPublicStoreInvitation.mockReturnValueOnce(throwError(() => new Error('expirado')));
    await firstValueFrom(store.load('token-2'));
    expect(store.error()).toBe('expirado');
  });

  it('debe limpiar la invitación previa al recargar un token inválido o con error', async () => {
    const store = setup();
    await firstValueFrom(store.load('token-1'));
    expect(store.invitation()).toEqual(invitation);

    await firstValueFrom(store.load(''));
    expect(store.invitation()).toBeNull();
    expect(store.error()).toContain('no es válido');

    await firstValueFrom(store.load('token-1'));
    expect(store.invitation()).toEqual(invitation);
    service.getPublicStoreInvitation.mockReturnValueOnce(throwError(() => new Error('expirado')));
    await firstValueFrom(store.load('token-2'));
    expect(store.invitation()).toBeNull();
    expect(store.error()).toBe('expirado');
  });

  it('debe crear la cuenta y guardar la sesión', async () => {
    const store = setup();

    const accepted = await firstValueFrom(
      store.accept('token-1', {
        email: 'vendedor@empresa.test',
        name: 'Vendedor',
        password: 'ClaveSegura2026!',
      }),
    );

    expect(accepted).toBe(true);
    expect(service.acceptStoreInvitation).toHaveBeenCalledWith('token-1', {
      email: 'vendedor@empresa.test',
      name: 'Vendedor',
      password: 'ClaveSegura2026!',
    });
    expect(auth.setSession).toHaveBeenCalledWith(session);
    expect(store.accepted()).toBe(true);
    expect(store.error()).toBeNull();
  });

  it('debe registrar el error al crear la cuenta o aceptar con la cuenta actual', async () => {
    const store = setup();
    service.acceptStoreInvitation.mockReturnValueOnce(throwError(() => new Error('correo usado')));
    expect(
      await firstValueFrom(
        store.accept('token-1', {
          email: 'vendedor@empresa.test',
          name: 'Vendedor',
          password: 'ClaveSegura2026!',
        }),
      ),
    ).toBe(false);
    expect(store.error()).toBe('correo usado');

    service.acceptExistingStoreInvitation.mockReturnValueOnce(
      throwError(() => new Error('otra empresa')),
    );
    expect(await firstValueFrom(store.acceptExisting('token-1'))).toBe(false);
    expect(store.error()).toBe('otra empresa');
  });

  it('debe aceptar el enlace con la cuenta actual y rechazar tokens vacíos', async () => {
    const store = setup();

    expect(await firstValueFrom(store.acceptExisting('token-1'))).toBe(true);
    expect(service.acceptExistingStoreInvitation).toHaveBeenCalledWith('token-1');
    expect(auth.setSession).toHaveBeenCalledWith(session);
    expect(store.accepted()).toBe(true);
    expect(await firstValueFrom(store.acceptExisting(''))).toBe(false);
  });

  it('debe crear la tienda y renovar la sesión', async () => {
    const store = setup();

    const created = await firstValueFrom(
      store.createStore({ name: 'Mi Tienda', description: 'Principal' }),
    );

    expect(created).toEqual(createdStore);
    expect(portal.createStore).toHaveBeenCalledWith({
      name: 'Mi Tienda',
      description: 'Principal',
    });
    expect(auth.refreshTokenOnce).toHaveBeenCalled();
    expect(store.createdStore()).toEqual(createdStore);
    expect(store.sessionRefreshed()).toBe(true);
    expect(store.storeError()).toBeNull();
  });

  it('debe registrar el error al crear la tienda', async () => {
    const store = setup();
    vi.mocked(portal.createStore!).mockReturnValueOnce(throwError(() => new Error('sin cupo')));

    const created = await firstValueFrom(store.createStore({ name: 'Mi Tienda' }));

    expect(created).toBeNull();
    expect(store.storeError()).toBe('sin cupo');
    expect(store.createdStore()).toBeNull();
  });

  it('debe usar mensajes por defecto y limpiar errores', async () => {
    const store = setup();

    service.getPublicStoreInvitation.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.load('token-1'));
    expect(store.error()).toBe('El enlace no es válido o expiró.');

    service.acceptStoreInvitation.mockReturnValueOnce(throwError(() => new Error('')));
    expect(
      await firstValueFrom(
        store.accept('token-1', {
          email: 'vendedor@empresa.test',
          name: 'Vendedor',
          password: 'ClaveSegura2026!',
        }),
      ),
    ).toBe(false);
    expect(store.error()).toBe('No se pudo crear tu cuenta con este enlace.');

    service.acceptExistingStoreInvitation.mockReturnValueOnce(throwError(() => new Error('')));
    expect(await firstValueFrom(store.acceptExisting('token-1'))).toBe(false);
    expect(store.error()).toBe('No se pudo aceptar el enlace con tu cuenta.');

    vi.mocked(portal.createStore!).mockReturnValueOnce(throwError(() => new Error('')));
    expect(await firstValueFrom(store.createStore({ name: 'Mi Tienda' }))).toBeNull();
    expect(store.storeError()).toBe('No se pudo crear la tienda.');

    store.clearError();
    expect(store.error()).toBeNull();
    expect(store.storeError()).toBeNull();
  });

  it('debe ignorar acciones concurrentes o sin token', async () => {
    const store = setup();
    const pendingAccept = new Subject<typeof session>();
    service.acceptStoreInvitation.mockReturnValueOnce(pendingAccept.asObservable());

    expect(
      await firstValueFrom(
        store.accept('', {
          email: 'vendedor@empresa.test',
          name: 'Vendedor',
          password: 'ClaveSegura2026!',
        }),
      ),
    ).toBe(false);
    store
      .accept('token-1', {
        email: 'vendedor@empresa.test',
        name: 'Vendedor',
        password: 'ClaveSegura2026!',
      })
      .subscribe();
    expect(store.accepting()).toBe(true);
    expect(
      await firstValueFrom(
        store.accept('token-1', {
          email: 'vendedor@empresa.test',
          name: 'Vendedor',
          password: 'ClaveSegura2026!',
        }),
      ),
    ).toBe(false);
    pendingAccept.next(session);
    pendingAccept.complete();
    expect(store.accepting()).toBe(false);

    const pendingStore = new Subject<typeof createdStore>();
    vi.mocked(portal.createStore!).mockReturnValueOnce(pendingStore.asObservable());
    const firstStore = firstValueFrom(store.createStore({ name: 'Primera' }));
    expect(store.savingStore()).toBe(true);
    expect(await firstValueFrom(store.createStore({ name: 'Segunda' }))).toBeNull();
    pendingStore.next(createdStore);
    pendingStore.complete();
    await expect(firstStore).resolves.toEqual(createdStore);
    expect(store.savingStore()).toBe(false);
  });
});
