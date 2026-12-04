import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { LoyaltyProgramStore } from './loyalty-program.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('LoyaltyProgramStore', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repository = {
      list: vi.fn(() => of([{ id: 'p-1', nombre: 'Club', puntos_por_unidad: 1 }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        LoyaltyProgramStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    });
    return TestBed.inject(LoyaltyProgramStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga el programa existente', async () => {
    const store = setup();
    await store.load();

    expect(store.program()).toEqual({ id: 'p-1', nombre: 'Club', puntos_por_unidad: 1 });
  });

  it('guarda con PUT y recarga', async () => {
    const store = setup();
    await store.load();

    await expect(store.save({ nombre: 'Club', activo: true })).resolves.toBe(true);

    expect(repository.action).toHaveBeenCalledWith('PUT', '/fidelizacion/programa', {
      nombre: 'Club',
      activo: true,
    });
    expect(repository.list).toHaveBeenCalledTimes(2);
  });

  it('expone el error de guardado', async () => {
    const store = setup();
    repository.action.mockReturnValue(throwError(() => new Error('boom')));

    await expect(store.save({ nombre: 'Club' })).resolves.toBe(false);
    expect(store.error()).toBe('boom');
  });
});
