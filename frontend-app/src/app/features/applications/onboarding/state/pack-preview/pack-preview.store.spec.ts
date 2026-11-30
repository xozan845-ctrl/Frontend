import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BusinessSetupStore } from '@domains/businesses/public-api';
import { PackPreviewStore } from './pack-preview.store';

describe('PackPreviewStore', () => {
  it('debe ocultar features desconocidos cuando proyecta la configuración del pack', () => {
    const selectedPack = signal<{ config: unknown } | null>(null);
    TestBed.configureTestingModule({
      providers: [PackPreviewStore, { provide: BusinessSetupStore, useValue: { selectedPack } }],
    });
    const store = TestBed.inject(PackPreviewStore);
    expect(store.configuration().status).toBe('absent');
    selectedPack.set({
      config: {
        ui: {
          schema_version: 1,
          forms: [
            { id: 'item', feature_key: 'catalogo.items', title: 'Artículo', fields: [] },
            { id: 'future', feature_key: 'future.module', title: 'Futuro', fields: [] },
          ],
        },
      },
    });
    expect(store.configuration().forms.map((form) => form.id)).toEqual(['item']);
    selectedPack.set({ config: { ui: { schema_version: 99 } } });
    expect(store.configuration().status).toBe('unsupported');
    expect(store.configuration().forms).toEqual([]);
  });
});
