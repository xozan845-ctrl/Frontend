import { TestBed } from '@angular/core/testing';
import { patchState, signalStore, withState, withMethods } from '@ngrx/signals';
import { withContextIsolation } from './context-isolation.functions';
import { ContextIsolationService } from './context-isolation.service';

describe('withContextIsolation', () => {
  it('debe vaciar datos anteriores cuando cambia el contexto autenticado', () => {
    const Store = signalStore(
      withState({ items: [] as string[] }),
      withContextIsolation(),
      withMethods((store) => ({
        add() {
          patchState(store, { items: ['anterior'] });
        },
      })),
    );
    TestBed.configureTestingModule({ providers: [Store] });
    const store = TestBed.inject(Store);
    store.add();
    TestBed.inject(ContextIsolationService).enterContext('nuevo');
    expect(store.items()).toEqual([]);
  });
});
