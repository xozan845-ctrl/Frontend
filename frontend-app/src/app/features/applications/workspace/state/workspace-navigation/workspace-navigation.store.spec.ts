import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuthStore, type User } from '@domains/session/public-api';
import { BusinessContextStore, type BusinessManifest } from '@domains/businesses/public-api';
import { adaptBusinessManifestFromBackend } from '@domains/businesses/adapters/business-manifest/business-manifest.adapter';
import retail from '@domains/businesses/adapters/business-manifest/fixtures/retail.fixture.json';
import { WorkspaceNavigationStore } from './workspace-navigation.store';

describe('WorkspaceNavigationStore', () => {
  it('compone el menú con features y permisos y usa fallback para configuración futura', () => {
    const user = signal<User>({
      id: 'u',
      name: 'Test',
      email: 'test@example.invalid',
      role: 'empresario',
      tenantId: retail.empresa_id,
      businessId: retail.negocio_id,
      permissions: ['catalogo.leer'],
    });
    const base = adaptBusinessManifestFromBackend(retail);
    const manifest = signal<BusinessManifest | null>({
      ...base,
      features: [...base.features, 'catalogo.items'],
      capabilities: [
        ...base.capabilities,
        {
          code: 'catalogo_items',
          name: 'Catálogo',
          module: 'item',
          active: true,
          config: {},
          features: ['catalogo.items'],
        },
      ],
    });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: { user } },
        { provide: BusinessContextStore, useValue: { manifest } },
      ],
    });
    const store = TestBed.inject(WorkspaceNavigationStore);
    expect(store.entryRoute()).toBe('/app/empresa/productos');
    expect(store.companyGroups().length).toBeGreaterThan(0);
    expect(store.storeGroups()).toEqual([]);
    expect(store.schemaWarning()).toBe(false);
    manifest.set({
      ...manifest()!,
      pack: { ...manifest()!.pack!, config: { ui: { schema_version: 2, forms: [] } } },
      features: [...manifest()!.features, 'futura.nueva'],
    });
    TestBed.tick();
    expect(store.schemaWarning()).toBe(true);
    expect(store.unsupportedFeatures()).toContain('futura.nueva');
    expect(warning).toHaveBeenCalled();
    user.set({ ...user(), permissions: [] });
    expect(store.availableModules()).toEqual([]);
    expect(store.entryRoute()).toBeNull();
    warning.mockRestore();
  });
  it('debe ocultar operaciones cuando falta el manifiesto aunque exista un permiso', () => {
    const user = signal<User>({
      id: 'u',
      name: 'Test',
      email: 'test@example.invalid',
      role: 'empresario',
      tenantId: 'company',
      businessId: 'business',
      permissions: ['catalogo.leer'],
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: { user } },
        { provide: BusinessContextStore, useValue: { manifest: () => null } },
      ],
    });
    expect(
      TestBed.inject(WorkspaceNavigationStore)
        .visibleModules()
        .some((module) => module.id === 'company.catalog'),
    ).toBe(false);
  });
});
