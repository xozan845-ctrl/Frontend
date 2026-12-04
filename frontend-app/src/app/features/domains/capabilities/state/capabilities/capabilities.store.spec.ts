import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CapabilitiesStore } from './capabilities.store';
import { CAPABILITY_MANIFEST_REPOSITORY } from '../../repositories/capability-manifest.repository';
import type { CapabilityManifest } from '../../models/capability-manifest.model';
import type { User } from '@domains/session/public-api';
import type { CapabilityModule } from '@core/workspace/models/capability-module.model';

const manifest: CapabilityManifest = {
  companyId: 'e-1',
  businessId: 'n-1',
  verticalId: 'belleza',
  pack: { code: 'pack_belleza', version: 1, name: 'Belleza', config: {} },
  models: [],
  capabilities: [
    {
      code: 'agenda_recursos',
      name: 'Agenda',
      module: 'scheduling',
      active: true,
      config: {},
      features: ['agenda.citas'],
    },
    {
      code: 'inventario_lotes',
      name: 'Lotes',
      module: 'catalog',
      active: false,
      config: {},
      features: ['inventario.lotes'],
    },
  ],
  features: ['agenda.citas', 'catalogo.items'],
};

const user: User = {
  id: 'u-1',
  email: 'u@test.com',
  name: 'U',
  role: 'empresario',
  tenantId: 'e-1',
  negocioId: 'n-1',
};

const moduleWithFeatures = (features: string[], featureMode: 'any' | 'all' = 'any') =>
  ({ id: 'x', features, featureMode }) as unknown as CapabilityModule;

describe('CapabilitiesStore', () => {
  let repo: { get: ReturnType<typeof vi.fn> };

  const setup = () => {
    repo = { get: vi.fn(() => of(manifest)) };
    TestBed.configureTestingModule({
      providers: [CapabilitiesStore, { provide: CAPABILITY_MANIFEST_REPOSITORY, useValue: repo }],
    });
    return TestBed.inject(CapabilitiesStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga el manifiesto una vez por empresa/negocio', async () => {
    const store = setup();

    await expect(store.ensureLoaded(user)).resolves.toBe(true);
    await expect(store.ensureLoaded(user)).resolves.toBe(true);

    expect(repo.get).toHaveBeenCalledTimes(1);
    expect(repo.get).toHaveBeenCalledWith('e-1', 'n-1');
    expect(store.verticalId()).toBe('belleza');
    expect(store.pack()?.code).toBe('pack_belleza');
    expect(store.ready()).toBe(true);
  });

  it('evalúa features y capacidades activas', async () => {
    const store = setup();
    await store.ensureLoaded(user);

    expect(store.hasFeature('agenda.citas')).toBe(true);
    expect(store.hasFeature('inventario.lotes')).toBe(false);
    expect(store.hasCapability('agenda_recursos')).toBe(true);
    expect(store.hasCapability('inventario_lotes')).toBe(false);
    expect(store.hasAnyFeature(['x', 'agenda.citas'])).toBe(true);
    expect(store.hasAllFeatures(['agenda.citas', 'catalogo.items'])).toBe(true);
  });

  it('no muestra módulos feature-gated antes de cargar el manifiesto', () => {
    const store = setup();

    expect(store.canView(moduleWithFeatures(['agenda.citas']))).toBe(false);
    expect(store.canView({ id: 'baseline' } as CapabilityModule)).toBe(true);
  });

  it('respeta any/all y el manifiesto cargado', async () => {
    const store = setup();
    await store.ensureLoaded(user);

    expect(store.canView(moduleWithFeatures(['agenda.citas']))).toBe(true);
    expect(store.canView(moduleWithFeatures(['agenda.citas', 'inventario.lotes']))).toBe(true);
    expect(store.canView(moduleWithFeatures(['agenda.citas', 'inventario.lotes'], 'all'))).toBe(
      false,
    );
    expect(store.canView(moduleWithFeatures(['inventario.lotes']))).toBe(false);
  });

  it('recarga y limpia el estado', async () => {
    const store = setup();
    await store.ensureLoaded(user);

    await expect(store.reload()).resolves.toBe(true);
    expect(repo.get).toHaveBeenCalledTimes(2);

    store.reset();
    expect(store.ready()).toBe(false);
    expect(store.featureSet().size).toBe(0);
  });

  it('falla cerrado si el backend no devuelve manifiesto', async () => {
    repo = { get: vi.fn(() => of(null)) };
    TestBed.configureTestingModule({
      providers: [CapabilitiesStore, { provide: CAPABILITY_MANIFEST_REPOSITORY, useValue: repo }],
    });
    const store = TestBed.inject(CapabilitiesStore);

    await expect(store.ensureLoaded(user)).resolves.toBe(false);
    expect(store.error()).toContain('manifiesto');
    expect(store.canView(moduleWithFeatures(['agenda.citas']))).toBe(false);
  });

  it('falla cerrado si la petición lanza error', async () => {
    repo = { get: vi.fn(() => throwError(() => new Error('boom'))) };
    TestBed.configureTestingModule({
      providers: [CapabilitiesStore, { provide: CAPABILITY_MANIFEST_REPOSITORY, useValue: repo }],
    });
    const store = TestBed.inject(CapabilitiesStore);

    await expect(store.ensureLoaded(user)).resolves.toBe(false);
    expect(store.error()).toBe('boom');
  });

  it('sin empresa no hay manifiesto que cargar', async () => {
    const store = setup();
    await expect(
      store.ensureLoaded({ id: 'u', email: 'a@b.c', name: 'A', role: 'super_admin' }),
    ).resolves.toBe(true);
    expect(repo.get).not.toHaveBeenCalled();
  });
});
