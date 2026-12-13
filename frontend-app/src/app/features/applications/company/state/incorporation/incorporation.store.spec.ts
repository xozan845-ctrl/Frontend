import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { IncorporationStore } from './incorporation.store';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { AuthStore } from '../../../auth/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import type { IncorporationInvitation } from '../../models/personal.model';

const invitation: IncorporationInvitation = {
  valid: true,
  email: 'nuevo@empresa.test',
  name: 'Nuevo',
  type: 'contratacion',
  companyName: 'Empresa Demo',
  roleName: 'Cajero',
  storeId: null,
  positionId: null,
  expiresAt: null,
};

describe('IncorporationStore', () => {
  const service = {
    getIncorporation: vi.fn(() => of(invitation)),
    acceptIncorporation: vi.fn(() =>
      of({
        user: {
          id: 'u-1',
          name: 'Nuevo',
          email: 'nuevo@empresa.test',
          role: 'operativo',
          tenantId: 'e-1',
          negocioId: 'n-1',
        },
        token: 'token',
      }),
    ),
  };
  const auth = { setSession: vi.fn() };
  const notifications = { showSuccess: vi.fn(), showError: vi.fn() };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        IncorporationStore,
        { provide: CompanyPersonalService, useValue: service },
        { provide: AuthStore, useValue: auth },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    return TestBed.inject(IncorporationStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar una invitación válida', async () => {
    const store = setup();

    await firstValueFrom(store.load('token-1'));

    expect(store.invitation()).toEqual(invitation);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('debe registrar error con token vacío o invitación inválida', async () => {
    const store = setup();

    await firstValueFrom(store.load(''));
    expect(store.error()).toContain('no es válido');

    service.getIncorporation.mockReturnValueOnce(throwError(() => new Error('expirada')));
    await firstValueFrom(store.load('token-1'));
    expect(store.error()).toBe('expirada');
  });

  it('debe aceptar la incorporación y guardar la sesión', async () => {
    const store = setup();

    const accepted = await firstValueFrom(
      store.accept('token-1', { name: 'Nuevo', password: 'secreto123' }),
    );

    expect(accepted).toBe(true);
    expect(auth.setSession).toHaveBeenCalled();
    expect(store.accepted()).toBe(true);
    expect(store.accepting()).toBe(false);
    expect(notifications.showSuccess).toHaveBeenCalled();
  });

  it('debe registrar el error al aceptar', async () => {
    const store = setup();
    service.acceptIncorporation.mockReturnValueOnce(throwError(() => new Error('boom')));

    const accepted = await firstValueFrom(
      store.accept('token-1', { name: 'Nuevo', password: 'secreto123' }),
    );

    expect(accepted).toBe(false);
    expect(store.accepted()).toBe(false);
    expect(store.error()).toBe('boom');
    expect(notifications.showError).toHaveBeenCalled();
  });

  it('debe rechazar token vacío y limpiar el estado', async () => {
    const store = setup();

    expect(await firstValueFrom(store.accept('', { name: 'Nuevo', password: 'secreto123' }))).toBe(
      false,
    );
    expect(service.acceptIncorporation).not.toHaveBeenCalled();

    store.reset();
    expect(store.invitation()).toBeNull();
    expect(store.error()).toBeNull();
  });
});
