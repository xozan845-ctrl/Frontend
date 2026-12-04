import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { IntelligenceStore } from './intelligence.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('IntelligenceStore', () => {
  const setup = () => {
    const repository = {
      list: vi.fn((endpoint: string) => of([{ endpoint, valor: 1 }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        IntelligenceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    });
    return { store: TestBed.inject(IntelligenceStore), repository };
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga todos los paneles de inteligencia', async () => {
    const { store, repository } = setup();
    await store.load();

    expect(store.panels()).toHaveLength(6);
    expect(repository.list).toHaveBeenCalledWith('/inteligencia/resumen');
    expect(repository.list).toHaveBeenCalledWith('/inteligencia/me/score');
    expect(store.loading()).toBe(false);
  });

  it('no recarga si ya hay paneles salvo force', async () => {
    const { store, repository } = setup();
    await store.load();
    await store.load();
    expect(repository.list).toHaveBeenCalledTimes(6);

    await store.load(true);
    expect(repository.list).toHaveBeenCalledTimes(12);
  });

  it('tolera un endpoint caído y conserva los demás paneles', async () => {
    const repository = {
      list: vi.fn((endpoint: string) =>
        endpoint.includes('demanda') ? of([]) : of([{ valor: 1 }]),
      ),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        IntelligenceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    });
    const store = TestBed.inject(IntelligenceStore);

    await store.load();

    expect(store.panels().find((panel) => panel.key === 'demanda')?.rows).toEqual([]);
    expect(store.panels().find((panel) => panel.key === 'resumen')?.rows).toHaveLength(1);
  });
});
