import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ZonasStore } from './zonas.store';
import { ZONA_REPOSITORY, ZonaRepository } from '../../repositories/zona.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { Zona } from '../../models/zona.model';

const zonaActiva: Zona = {
  id: 'zona-1',
  companyId: 'empresa-demo',
  businessId: null,
  nombre: 'Centro histórico',
  codigo: 'centro-1',
  color: '#2563eb',
  activo: true,
  createdAt: '2026-10-21T10:00:00.000Z',
  updatedAt: '2026-10-22T10:00:00.000Z',
};
const zonaInactiva: Zona = {
  ...zonaActiva,
  id: 'zona-2',
  nombre: 'Zona Norte',
  codigo: 'norte',
  activo: false,
};

describe('ZonasStore', () => {
  let repo: ZonaRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const setup = () => {
    repo = {
      list: vi.fn(() => of<Zona[]>([zonaActiva, zonaInactiva])),
      create: vi.fn((input) =>
        of<Zona>({
          ...zonaActiva,
          id: 'zona-3',
          nombre: input.nombre,
          codigo: input.codigo,
          activo: true,
        }),
      ),
      update: vi.fn((id, input) => of<Zona>({ ...zonaActiva, id, ...input })),
      remove: vi.fn(() => of<void>(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        ZonasStore,
        { provide: ZONA_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(ZonasStore);
  };
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar zonas, ordenarlas y derivar contadores', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));
    expect(store.selectedZona()?.id).toBe('zona-1');
    expect(store.totalZonas()).toBe(2);
    expect(store.activeCount()).toBe(1);
    expect(store.inactiveCount()).toBe(1);
  });

  it('debe filtrar por búsqueda y estado', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));
    store.setQuery('norte');
    expect(store.filteredZonas().map((z) => z.id)).toEqual(['zona-2']);
    store.setQuery('');
    store.setStatusFilter('activa');
    expect(store.filteredZonas().map((z) => z.id)).toEqual(['zona-1']);
    store.setStatusFilter('all');
    expect(store.filteredZonas()).toHaveLength(2);
  });

  it('debe crear, actualizar, alternar y eliminar zonas', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));

    store.create({ nombre: 'Zona Sur', codigo: 'sur' });
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(3));
    expect(store.selectedZonaId()).toBe('zona-3');
    expect(notification.showSuccess).toHaveBeenCalledWith('Zona creada.');

    store.update({ id: 'zona-2', cambios: { activo: true } });
    await vi.waitFor(() => expect(store.activeCount()).toBe(3));
    expect(notification.showSuccess).toHaveBeenCalledWith('Zona actualizada.');

    store.remove('zona-3');
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));
    expect(store.selectedZonaId()).toBe('zona-1');
    expect(notification.showSuccess).toHaveBeenCalledWith('Zona eliminada.');
  });

  it('debe registrar errores de carga y de acciones', async () => {
    const store = setup();
    vi.mocked(repo.list).mockReturnValue(throwError(() => new Error('sin zonas')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('sin zonas'));
    expect(notification.showError).toHaveBeenCalledWith('sin zonas');

    vi.mocked(repo.create).mockReturnValue(throwError(() => new Error('duplicada')));
    store.create({ nombre: 'Centro', codigo: 'centro-1' });
    await vi.waitFor(() => expect(store.actionError()).toBe('duplicada'));
    expect(store.saving()).toBe(false);
    store.clearActionError();
    expect(store.actionError()).toBeNull();
  });

  it('debe conservar selección válida, filtrar acentos y limpiar errores', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));
    store.selectZona('zona-2');
    store.load();
    await vi.waitFor(() => expect(store.selectedZonaId()).toBe('zona-2'));
    store.setQuery('  HISTÓRICO  ');
    expect(store.filteredZonas().map((zona) => zona.id)).toEqual(['zona-1']);
    store.setQuery('sin-coincidencias');
    expect(store.filteredZonas()).toEqual([]);
    store.setQuery('');
    store.setStatusFilter('inactiva');
    expect(store.filteredZonas().map((zona) => zona.id)).toEqual(['zona-2']);
    store.setStatusFilter('all');
    expect(store.filteredZonas()).toHaveLength(2);
    store.clearActionError();
    store.reset();
    expect(store.zonas()).toEqual([]);
    expect(store.selectedZonaId()).toBeNull();
  });

  it('debe manejar errores de actualizar y eliminar sin cambiar selección', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(2));
    vi.mocked(repo.update).mockReturnValue(throwError(() => new Error('fallo update')));
    store.update({ id: 'zona-1', cambios: { activo: false } });
    await vi.waitFor(() => expect(store.actionError()).toBe('fallo update'));
    expect(store.saving()).toBe(false);

    vi.mocked(repo.remove).mockReturnValue(throwError(() => new Error('fallo remove')));
    store.remove('zona-2');
    await vi.waitFor(() => expect(store.actionError()).toBe('fallo remove'));
    expect(store.zonas()).toHaveLength(2);
    expect(store.selectedZonaId()).toBe('zona-1');

    vi.mocked(repo.remove).mockReturnValue(of<void>(undefined));
    store.remove('zona-2');
    await vi.waitFor(() => expect(store.zonas()).toHaveLength(1));
    expect(store.selectedZonaId()).toBe('zona-1');
  });
});
