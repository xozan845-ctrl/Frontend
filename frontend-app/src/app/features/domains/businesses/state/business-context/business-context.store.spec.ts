import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import retail from '../../adapters/business-manifest/fixtures/retail.fixture.json';
import { adaptBusinessManifestFromBackend } from '../../adapters/business-manifest/business-manifest.adapter';
import type { AuthResponse, User } from '@domains/session/public-api';
import { AuthStore } from '@domains/session/public-api';
import {
  BUSINESS_REPOSITORY,
  type BusinessRepository,
} from '../../repositories/business.repository';
import { BusinessContextStore } from './business-context.store';
import type { Business } from '../../models/business.model';
import type { BusinessManifest } from '../../models/business-manifest.model';

const manifest = adaptBusinessManifestFromBackend(retail);
const first: Business = {
  id: manifest.businessId!,
  companyId: manifest.companyId,
  code: 'principal',
  name: 'Principal',
  verticalId: manifest.verticalId!,
  pack: manifest.pack,
  status: 'activo',
  isDefault: true,
};
const second: Business = {
  ...first,
  id: '33333333-3333-4333-8333-333333333333',
  code: 'segundo',
  name: 'Segundo',
};

describe('BusinessContextStore', () => {
  let repository: BusinessRepository;
  let user: ReturnType<typeof signal<User | null>>;
  let refresh: ReturnType<typeof signal<string | null>>;
  let store: InstanceType<typeof BusinessContextStore>;

  beforeEach(() => {
    user = signal<User | null>({
      id: 'user',
      email: 'test@example.invalid',
      name: 'Test',
      tenantId: first.companyId,
      businessId: first.id,
    });
    refresh = signal<string | null>('refresh');
    repository = {
      loadAvailableBusinesses: vi.fn(() => of([first])),
      loadCompanyBusinesses: vi.fn(() => of([first, second])),
      loadManifest: vi.fn(() => of(manifest)),
      selectBusiness: vi.fn(() =>
        of({
          user: { ...user()!, businessId: second.id },
          token: 'next',
          refreshToken: 'next-refresh',
        }),
      ),
      createBusiness: vi.fn(() => of(second)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: BUSINESS_REPOSITORY, useValue: repository },
        {
          provide: AuthStore,
          useValue: {
            user,
            refreshToken: refresh,
            setSession: (response: AuthResponse) => {
              user.set(response.user);
              refresh.set(response.refreshToken ?? null);
            },
          },
        },
      ],
    });
    store = TestBed.inject(BusinessContextStore);
  });

  it('debe resolver un negocio sin selector cuando coincide con el claim de sesión', () => {
    store.loadBusinesses();
    expect(store.ready()).toBe(true);
    expect(store.activeBusiness()?.id).toBe(first.id);
    expect(repository.selectBusiness).not.toHaveBeenCalled();
  });

  it('debe pedir selección cuando hay varios negocios y no hay claim activo', () => {
    user.set({ ...user()!, businessId: undefined });
    vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(of([first, second]));
    store.loadBusinesses();
    expect(store.needsSelection()).toBe(true);
    expect(store.manifest()).toBeNull();
  });

  it('debe fallar cerrado cuando el manifiesto pertenece al pack equivocado', () => {
    vi.mocked(repository.loadManifest).mockReturnValue(of({ ...manifest, verticalId: 'farmacia' }));
    store.loadBusinesses();
    expect(store.ready()).toBe(false);
    expect(store.error()).toContain('no corresponde');
  });

  it('debe rechazar una selección cuando no pertenece a los negocios autorizados', () => {
    store.loadBusinesses();
    store.selectBusiness(second.id);
    expect(repository.selectBusiness).not.toHaveBeenCalled();
    expect(store.manifest()).toBeNull();
  });

  it('debe conservar la sesión cuando el servidor rechaza el cambio con 403', () => {
    vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(of([first, second]));
    vi.mocked(repository.selectBusiness).mockReturnValue(
      throwError(() => new Error('Acceso denegado (403)')),
    );
    store.loadBusinesses();
    store.selectBusiness(second.id);
    expect(user()?.businessId).toBe(first.id);
    expect(store.manifest()).toBeNull();
    expect(store.error()).toContain('403');
  });

  it('debe cancelar la lectura anterior cuando cambia de negocio antes de recibir su manifiesto', () => {
    const pending = new Subject<BusinessManifest>();
    vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(of([first, second]));
    vi.mocked(repository.loadManifest).mockImplementation((_company, id) =>
      id === first.id ? pending : of({ ...manifest, businessId: second.id }),
    );
    store.loadBusinesses();
    store.selectBusiness(second.id);
    pending.next(manifest);
    expect(store.activeBusiness()?.id).toBe(second.id);
    expect(store.manifest()?.businessId).toBe(second.id);
    expect(refresh()).toBe('next-refresh');
  });

  it('debe limpiar el contexto cuando se cierra la sesión', () => {
    store.loadBusinesses();
    TestBed.tick();
    user.set(null);
    TestBed.tick();
    expect(store.manifest()).toBeNull();
    expect(store.availableBusinesses()).toEqual([]);
  });

  it('un negocio único sin claim debe activar la sesión en servidor antes de continuar', async () => {
    user.set({ ...user()!, businessId: undefined });
    vi.mocked(repository.selectBusiness).mockReturnValue(
      of({ user: { ...user()!, businessId: first.id }, token: 'access', refreshToken: 'rotated' }),
    );
    expect(await store.ensureContext()).toBe(true);
    expect(repository.selectBusiness).toHaveBeenCalledWith('refresh', first.id);
    expect(await store.ensureContext()).toBe(true);
    expect(repository.loadAvailableBusinesses).toHaveBeenCalledOnce();
    store.reloadManifest();
    expect(repository.loadManifest).toHaveBeenCalledTimes(2);
  });
  it('sin empresa o con listado ajeno no resuelve un contexto operativo', async () => {
    user.set({ ...user()!, tenantId: undefined, businessId: undefined });
    expect(await store.ensureContext()).toBe(false);
    user.set({ ...user()!, tenantId: first.companyId });
    vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(
      of([{ ...first, companyId: 'otra' }]),
    );
    store.loadBusinesses();
    expect(store.error()).toContain('fuera del contexto');
  });
  it('un claim retirado del listado no se sustituye silenciosamente por otro negocio', () => {
    user.set({ ...user()!, businessId: second.id });
    store.loadBusinesses();
    expect(store.error()).toContain('ya no está disponible');
    expect(store.manifest()).toBeNull();
  });
  it('una sesión devuelta para otro negocio se rechaza y una rotación tardía tras logout se ignora', () => {
    vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(of([first, second]));
    store.loadBusinesses();
    vi.mocked(repository.selectBusiness).mockReturnValue(
      of({ user: { ...user()!, businessId: first.id }, token: 'access', refreshToken: 'rotated' }),
    );
    store.selectBusiness(second.id);
    expect(store.error()).toContain('diferente al solicitado');
    const pending = new Subject<AuthResponse>();
    vi.mocked(repository.selectBusiness).mockReturnValue(pending);
    store.selectBusiness(second.id);
    user.set(null);
    refresh.set(null);
    pending.next({
      user: {
        id: 'user',
        name: 'Test',
        email: 'test@example.invalid',
        tenantId: first.companyId,
        businessId: second.id,
      },
      token: 'access',
      refreshToken: 'rotated',
    });
    expect(user()).toBeNull();
    expect(store.manifest()).toBeNull();
    expect(store.selecting()).toBe(false);
  });

  it('un cambio externo de permisos vuelve a resolver el manifiesto con el mismo usuario', () => {
    store.loadBusinesses();
    TestBed.tick();
    vi.mocked(repository.loadAvailableBusinesses).mockClear();
    user.set({ ...user()!, permissions: [] });
    TestBed.tick();
    expect(repository.loadAvailableBusinesses).toHaveBeenCalledOnce();
    expect(store.ready()).toBe(true);
  });

  it('la espera del guard termina cuando la consulta no responde sin conceder acceso', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(repository.loadAvailableBusinesses).mockReturnValue(new Subject<Business[]>());
      const result = store.ensureContext();
      await vi.advanceTimersByTimeAsync(20001);
      expect(await result).toBe(false);
      expect(store.ready()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('una lectura tardía de una sesión sustituida no instala el manifiesto anterior', () => {
    const pending = new Subject<BusinessManifest>();
    vi.mocked(repository.loadManifest).mockReturnValue(pending);
    store.loadBusinesses();
    user.set({ ...user()!, tenantId: 'other', businessId: 'other' });
    pending.next(manifest);
    expect(store.manifest()).toBeNull();
  });
});
