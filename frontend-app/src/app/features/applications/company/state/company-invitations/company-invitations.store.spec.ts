import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CompanyInvitationsStore } from './company-invitations.store';
import { COMPANY_INVITATION_REPOSITORY } from '../../repositories/company-invitation.repository';
import { NotificationService } from '@core/services/notification/notification.service';

describe('CompanyInvitationsStore', () => {
  it('carga vendedores y genera una invitación', async () => {
    const repository = {
      list: vi.fn(() => of({ sellers: [], invitations: [] })),
      create: vi.fn(() =>
        of({
          id: 'i-1',
          companyId: 'c-1',
          storeId: 't-1',
          storeName: 'Centro',
          email: 'v@test',
          status: 'pendiente',
          expiresAt: '2026-10-26',
          invitationUrl: 'https://app.test/invite',
        }),
      ),
      revoke: vi.fn(() => of(true)),
      getPublic: vi.fn(),
      accept: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyInvitationsStore,
        { provide: COMPANY_INVITATION_REPOSITORY, useValue: repository },
        { provide: NotificationService, useValue: { showSuccess: vi.fn(), showError: vi.fn() } },
      ],
    });
    const store = TestBed.inject(CompanyInvitationsStore);
    store.load('c-1');
    store.createInvitation({
      companyId: 'c-1',
      data: { email: 'v@test', storeId: 't-1' },
    });
    await vi.waitFor(() => expect(store.lastInvitation()?.id).toBe('i-1'));
    expect(repository.create).toHaveBeenCalled();
    expect(store.pendingInvitations()).toHaveLength(1);
    expect(store.pastInvitations()).toHaveLength(0);
  });

  it('revoca invitaciones y maneja errores de carga y guardado', async () => {
    const notification = { showSuccess: vi.fn(), showError: vi.fn() };
    const repository = {
      list: vi.fn(() => throwError(() => new Error('No se pudo cargar.'))),
      create: vi.fn(() => throwError(() => new Error('No se pudo crear.'))),
      revoke: vi.fn(() => throwError(() => new Error('No se pudo revocar.'))),
      getPublic: vi.fn(),
      accept: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyInvitationsStore,
        { provide: COMPANY_INVITATION_REPOSITORY, useValue: repository },
        { provide: NotificationService, useValue: notification },
      ],
    });
    const store = TestBed.inject(CompanyInvitationsStore);

    store.load('c-1');
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo cargar.'));
    store.createInvitation({
      companyId: 'c-1',
      data: { email: 'v@test', storeId: 't-1' },
    });
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo crear.'));
    store.revokeInvitation({ companyId: 'c-1', invitationId: 'i-1' });
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo revocar.'));

    store.clearError();
    store.clearLastInvitation();
    store.reset();
    expect(store.error()).toBeNull();
    expect(notification.showError).toHaveBeenCalledTimes(3);
  });

  it('usa mensajes por defecto cuando los errores no traen detalle', async () => {
    const notification = { showSuccess: vi.fn(), showError: vi.fn() };
    const repository = {
      list: vi.fn(() => throwError(() => new Error(''))),
      create: vi.fn(() => throwError(() => new Error(''))),
      revoke: vi.fn(() => throwError(() => new Error(''))),
      getPublic: vi.fn(),
      accept: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyInvitationsStore,
        { provide: COMPANY_INVITATION_REPOSITORY, useValue: repository },
        { provide: NotificationService, useValue: notification },
      ],
    });
    const store = TestBed.inject(CompanyInvitationsStore);

    store.load('c-1');
    await vi.waitFor(() => expect(store.error()).toBe('No se pudieron cargar los vendedores.'));
    store.createInvitation({
      companyId: 'c-1',
      data: { email: 'v@test', storeId: 't-1' },
    });
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo generar la invitación.'));
    store.revokeInvitation({ companyId: 'c-1', invitationId: 'i-1' });
    await vi.waitFor(() => expect(store.error()).toBe('No se pudo revocar la invitación.'));
    expect(notification.showError).toHaveBeenCalledTimes(3);
  });

  it('refleja el avatar del vendedor al aplicarlo', async () => {
    const repository = {
      list: vi.fn(() =>
        of({
          sellers: [
            { id: 's-1', name: 'Vera', email: 'v@test', role: 'vendedor' },
            { id: 's-2', name: 'Ana', email: 'a@test', role: 'vendedor' },
          ],
          invitations: [],
        }),
      ),
      create: vi.fn(),
      revoke: vi.fn(),
      getPublic: vi.fn(),
      accept: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        CompanyInvitationsStore,
        { provide: COMPANY_INVITATION_REPOSITORY, useValue: repository },
        { provide: NotificationService, useValue: { showSuccess: vi.fn(), showError: vi.fn() } },
      ],
    });
    const store = TestBed.inject(CompanyInvitationsStore);
    store.load('c-1');
    await vi.waitFor(() => expect(store.sellers()).toHaveLength(2));

    store.applySellerAvatar('s-1', { avatarObjectId: 'a-1', avatarUrl: '/avatar-1' });
    expect(store.sellers()[0]).toMatchObject({
      avatarObjectId: 'a-1',
      avatarUrl: '/avatar-1',
    });
    expect(store.sellers()[1].avatarUrl).toBeUndefined();
  });
});
