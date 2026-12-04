import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClinicalRecordsStore } from './clinical-records.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { AuthStore } from '@domains/session/public-api';

describe('ClinicalRecordsStore', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repository = {
      list: vi.fn((endpoint: string) => {
        if (endpoint.includes('/registros/esquemas')) return of([{ tipo: 'historia_clinica' }]);
        if (endpoint.includes('/partes/p-1/registros')) return of([{ id: 'r-1', tipo: 'nota' }]);
        if (endpoint.includes('/partes')) return of([{ id: 'p-1', nombre: 'Ana' }]);
        return of([]);
      }),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'r-2' })),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        ClinicalRecordsStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
        { provide: AuthStore, useValue: { user: () => ({ tenantId: 'e-1' }) } },
      ],
    });
    return TestBed.inject(ClinicalRecordsStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga partes, esquemas y registros de la primera parte', async () => {
    const store = setup();
    await store.load();

    expect(store.partes()).toEqual([{ id: 'p-1', nombre: 'Ana' }]);
    expect(store.schemas()).toEqual([{ tipo: 'historia_clinica' }]);
    expect(store.selectedParteId()).toBe('p-1');
    expect(store.records()).toEqual([{ id: 'r-1', tipo: 'nota' }]);
  });

  it('cambia de parte y recarga sus registros', async () => {
    const store = setup();
    await store.load();
    repository.list.mockClear();

    await store.selectParte('p-1');

    expect(repository.list).toHaveBeenCalledWith('/empresas/e-1/partes/p-1/registros');
  });

  it('crea un registro en la parte seleccionada', async () => {
    const store = setup();
    await store.load();

    await expect(store.createRecord({ tipo: 'nota', titulo: 'Control' })).resolves.toBe(true);

    expect(repository.create).toHaveBeenCalledWith('/empresas/e-1/partes/p-1/registros', {
      tipo: 'nota',
      titulo: 'Control',
    });
  });

  it('guarda el esquema con PUT y recarga', async () => {
    const store = setup();
    await store.load();

    await expect(store.saveSchema('nota', { type: 'object' })).resolves.toBe(true);

    expect(repository.action).toHaveBeenCalledWith('PUT', '/empresas/e-1/registros/esquemas/nota', {
      esquema: { type: 'object' },
    });
  });

  it('falla cerrado sin empresa activa', async () => {
    TestBed.configureTestingModule({
      providers: [
        ClinicalRecordsStore,
        {
          provide: CAPABILITY_RESOURCE_REPOSITORY,
          useValue: {
            list: vi.fn(() => of([])),
            create: vi.fn(() => of({})),
            options: vi.fn(() => of([])),
            action: vi.fn(() => of({})),
          },
        },
        { provide: AuthStore, useValue: { user: () => null } },
      ],
    });
    const store = TestBed.inject(ClinicalRecordsStore);

    await store.load();
    expect(store.error()).toBe('No hay empresa activa.');
  });
});
