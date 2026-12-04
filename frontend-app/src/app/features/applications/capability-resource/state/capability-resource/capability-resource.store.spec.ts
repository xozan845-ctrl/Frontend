import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CapabilityResourceStore } from './capability-resource.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { CapabilityResourceConfig, ResourceRow } from '../../models/resource-config.model';

const config: CapabilityResourceConfig = {
  id: 'mesas',
  title: 'Mesas',
  description: '',
  feature: 'ordenes.mesas',
  endpoint: '/mesas',
  columns: [{ key: 'nombre', label: 'Nombre' }],
  fields: [{ key: 'codigo', label: 'Código', type: 'text', required: true }],
};
const rows: ResourceRow[] = [{ id: 'm-1', nombre: 'Mesa 1' }];

describe('CapabilityResourceStore', () => {
  let repo: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repo = {
      list: vi.fn(() => of(rows)),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'm-2' })),
      action: vi.fn(() => of({ ok: true })),
    };
    TestBed.configureTestingModule({
      providers: [
        CapabilityResourceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repo },
      ],
    });
    return TestBed.inject(CapabilityResourceStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga filas una vez por configuración', async () => {
    const store = setup();

    await store.load(config);
    await store.load(config);

    expect(repo.list).toHaveBeenCalledTimes(1);
    expect(store.rows()).toEqual(rows);
    expect(store.loadedConfigId()).toBe('mesas');
  });

  it('crea y recarga la lista', async () => {
    const store = setup();
    await store.load(config);

    await expect(store.create(config, { codigo: 'M2' })).resolves.toBe(true);

    expect(repo.create).toHaveBeenCalledWith('/mesas', { codigo: 'M2' });
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('expone el error de creación sin romper el estado', async () => {
    const store = setup();
    repo.create.mockReturnValue(throwError(() => new Error('boom')));
    await store.load(config);

    await expect(store.create(config, { codigo: 'M2' })).resolves.toBe(false);
    expect(store.error()).toBe('boom');
  });

  it('ejecuta acciones con el id de la fila y recarga', async () => {
    const store = setup();
    await store.load(config);

    await expect(
      store.runAction(
        config,
        { key: 'cancelar', label: 'Cancelar', method: 'POST', path: '/mesas/{id}/cancelar' },
        rows[0],
      ),
    ).resolves.toBe(true);

    expect(repo.action).toHaveBeenCalledWith('POST', '/mesas/m-1/cancelar', undefined);
    expect(repo.list).toHaveBeenCalledTimes(2);
  });

  it('carga opciones remotas de los selects', async () => {
    const store = setup();
    const withOptions: CapabilityResourceConfig = {
      ...config,
      fields: [
        {
          key: 'mesa_id',
          label: 'Mesa',
          type: 'select',
          optionsSource: { endpoint: '/mesas' },
        },
      ],
    };
    repo.options.mockReturnValue(of([{ id: 'm-1', nombre: 'Mesa 1' }]));

    await store.load(withOptions);

    expect(repo.options).toHaveBeenCalledWith('/mesas');
    expect(store.optionsFor('mesa_id')).toEqual([{ id: 'm-1', nombre: 'Mesa 1' }]);
  });

  it('permite resetear el estado', async () => {
    const store = setup();
    await store.load(config);
    store.reset();

    expect(store.rows()).toEqual([]);
    expect(store.loadedConfigId()).toBeNull();
  });
});
