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
  const session = {
    user: {
      id: 'u-1',
      name: 'Nuevo',
      email: 'nuevo@empresa.test',
      role: 'operativo',
      tenantId: 'e-1',
      negocioId: 'n-1',
    },
    token: 'token',
  };
  const service = {
    getIncorporation: vi.fn(() => of(invitation)),
    acceptIncorporation: vi.fn(() => of(session)),
    acceptExistingIncorporation: vi.fn(() => of(session)),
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

  it('debe limpiar la invitación previa al recargar un token inválido o con error', async () => {
    const store = setup();
    await firstValueFrom(store.load('token-1'));
    expect(store.invitation()).toEqual(invitation);

    await firstValueFrom(store.load(''));
    expect(store.invitation()).toBeNull();

    await firstValueFrom(store.load('token-1'));
    expect(store.invitation()).toEqual(invitation);
    service.getIncorporation.mockReturnValueOnce(throwError(() => new Error('expirada')));
    await firstValueFrom(store.load('token-2'));
    expect(store.invitation()).toBeNull();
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

  it('debe aceptar la incorporación con una cuenta existente', async () => {
    const store = setup();

    const accepted = await firstValueFrom(store.acceptExisting('token-1'));

    expect(accepted).toBe(true);
    expect(service.acceptExistingIncorporation).toHaveBeenCalledWith('token-1');
    expect(auth.setSession).toHaveBeenCalledWith(session);
    expect(store.accepted()).toBe(true);
    expect(store.accepting()).toBe(false);
    expect(notifications.showSuccess).toHaveBeenCalled();
  });

  it('debe registrar error al aceptar con cuenta existente y rechazar token vacío', async () => {
    const store = setup();
    service.acceptExistingIncorporation.mockReturnValueOnce(throwError(() => new Error('ajena')));

    expect(await firstValueFrom(store.acceptExisting('token-1'))).toBe(false);
    expect(store.error()).toBe('ajena');
    expect(await firstValueFrom(store.acceptExisting(''))).toBe(false);
  });

  it('debe usar mensajes por defecto cuando el error llega vacío', async () => {
    const store = setup();
    service.getIncorporation.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.load('token-1'));
    expect(store.error()).toBe('La invitación no existe o ya expiró.');

    service.acceptIncorporation.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.accept('token-1', { name: 'Nuevo', password: 'secreto123' }));
    expect(store.error()).toBe('No se pudo aceptar la incorporación.');

    service.acceptExistingIncorporation.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.acceptExisting('token-1'));
    expect(store.error()).toBe('No se pudo aceptar la incorporación con tu cuenta.');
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
