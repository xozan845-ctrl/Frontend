import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PodStore } from './pod.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { STORAGE_REPOSITORY } from '@features/applications/storage/public-api';
import { AuthStore } from '@domains/session/public-api';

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
    download: ReturnType<typeof vi.fn>;
  };

  const setup = (role = 'empresario') => {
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
      download: vi.fn(() =>
        of({
          url: 'https://minio.test/evidencia',
          expiresAt: '2026-12-29T12:10:00.000Z',
          name: 'foto.png',
          contentType: 'image/png',
          sizeBytes: 4,
        }),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        PodStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
        { provide: STORAGE_REPOSITORY, useValue: storage },
        { provide: AuthStore, useValue: { user: () => ({ role }) } },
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

  it('carga los envíos de la empresa y excluye los ya entregados o con POD', async () => {
    const store = setup('empresario');
    repository.list.mockReturnValue(
      of([
        { id: 'e-1', guia: 'G-1', order_id: 'o-1', estado: 'en_preparacion' },
        { id: 'e-2', guia: 'G-2', order_id: 'o-2', estado: 'entregada' },
        { id: 'e-3', guia: 'G-3', order_id: 'o-3', estado: 'enviada', pod_receptor: 'Ana' },
        { id: 'e-4', guia: 'G-4', order_id: 'o-4', estado: 'enviada' },
      ]),
    );

    store.loadShipments();

    await vi.waitFor(() => expect(store.shipments()).toHaveLength(4));
    expect(repository.list).toHaveBeenCalledWith('/empresarios/me/envios');
    expect(store.selectableShipments().map((shipment) => shipment.id)).toEqual(['e-1', 'e-4']);
    expect(store.selectedShipmentId()).toBe('e-1');
  });

  it('usa el listado admin para el rol administrador', async () => {
    const store = setup('platform_admin');
    store.loadShipments();
    await vi.waitFor(() => expect(repository.list).toHaveBeenCalledWith('/admin/envios'));
    expect(store.error()).toBeNull();
  });

  it('expone el error del backend', async () => {
    const store = setup();
    repository.action.mockReturnValue(throwError(() => new Error('boom')));
    const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });

    await expect(store.submit('e-1', 'Ana', '', photo, null)).resolves.toBe(false);
    expect(store.error()).toBe('boom');
  });

  it('actualiza la fila con la respuesta POD y selecciona el siguiente pendiente', async () => {
    const store = setup();
    repository.list.mockReturnValue(
      of([
        { id: 'e-1', guia: 'G-1', order_id: 'o-1', estado: 'en_preparacion' },
        { id: 'e-2', guia: 'G-2', order_id: 'o-2', estado: 'en_preparacion' },
      ]),
    );
    repository.action.mockReturnValue(
      of({
        data: {
          id: 'e-1',
          guia: 'G-1',
          order_id: 'o-1',
          estado: 'en_preparacion',
          pod_receptor: 'Ana',
          pod_notas: 'Portería',
          pod_foto_objeto_id: 'obj-1',
          pod_capturado_en: '2026-12-29T12:00:00.000Z',
        },
        meta: {},
      }),
    );
    store.loadShipments();
    await vi.waitFor(() => expect(store.shipments()).toHaveLength(2));
    const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });

    await expect(store.submit('e-1', 'Ana', 'Portería', photo, null)).resolves.toBe(true);
    expect(store.registeredShipments()).toHaveLength(1);
    expect(store.registeredShipments()[0]).toMatchObject({
      id: 'e-1',
      podReceptor: 'Ana',
      podPhotoId: 'obj-1',
      podNotas: 'Portería',
    });
    expect(store.selectedShipmentId()).toBe('e-2');
  });

  it('descarga evidencia desde storage y expone la URL', async () => {
    const store = setup();
    await expect(store.downloadEvidence('obj-1')).resolves.toBe(true);
    expect(storage.download).toHaveBeenCalledWith('obj-1');
    expect(store.downloadUrl()).toBe('https://minio.test/evidencia');
    expect(store.downloadingId()).toBeNull();

    storage.download.mockReturnValue(throwError(() => new Error('sin acceso')));
    await expect(store.downloadEvidence('obj-2')).resolves.toBe(false);
    expect(store.error()).toBe('sin acceso');
  });
});
