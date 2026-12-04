import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PodStore } from './pod.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { STORAGE_REPOSITORY } from '@features/applications/storage/public-api';

describe('PodStore', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };
  let storage: {
    requestUpload: ReturnType<typeof vi.fn>;
    uploadToUrl: ReturnType<typeof vi.fn>;
    confirm: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repository = {
      list: vi.fn(() => of([])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    storage = {
      requestUpload: vi.fn(() =>
        of({ objectId: 'o-1', uploadUrl: 'https://upload.test', headers: {} }),
      ),
      uploadToUrl: vi.fn(() => of(undefined)),
      confirm: vi.fn(() => of({ id: 'o-1' })),
    };
    TestBed.configureTestingModule({
      providers: [
        PodStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
        { provide: STORAGE_REPOSITORY, useValue: storage },
      ],
    });
    return TestBed.inject(PodStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('sube la foto y registra la prueba de entrega', async () => {
    const store = setup();
    const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });

    await expect(store.submit('e-1', 'Ana', 'Entregado', photo, null)).resolves.toBe(true);

    expect(storage.requestUpload).toHaveBeenCalled();
    expect(storage.uploadToUrl).toHaveBeenCalled();
    expect(storage.confirm).toHaveBeenCalledWith('o-1');
    expect(repository.action).toHaveBeenCalledWith('POST', '/envios/e-1/prueba-entrega', {
      receptor: 'Ana',
      notas: 'Entregado',
      foto_objeto_id: 'o-1',
    });
  });

  it('exige receptor y evidencia', async () => {
    const store = setup();
    await expect(store.submit('e-1', '', '', null, null)).resolves.toBe(false);
    expect(store.error()).toContain('receptor');

    await expect(store.submit('e-1', 'Ana', '', null, null)).resolves.toBe(false);
    expect(store.error()).toContain('evidencia');
  });

  it('expone el error del backend', async () => {
    const store = setup();
    repository.action.mockReturnValue(throwError(() => new Error('boom')));
    const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });

    await expect(store.submit('e-1', 'Ana', '', photo, null)).resolves.toBe(false);
    expect(store.error()).toBe('boom');
  });
});
