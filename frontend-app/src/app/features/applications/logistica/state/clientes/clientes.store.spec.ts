import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ClientesStore } from './clientes.store';
import { CLIENTE_REPOSITORY, ClienteRepository } from '../../repositories/cliente.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { ClienteLogistico } from '../../models/cliente.model';

const cliente: ClienteLogistico = {
  id: 'cliente-1',
  name: 'Farmacia Central',
  type: 'mayorista',
  email: 'c@test',
  phone: '8888',
  address: 'Calle 1',
  lat: 12.13,
  lng: -86.25,
  createdAt: '2026-10-21T10:00:00.000Z',
};
const sinUbicacion: ClienteLogistico = {
  ...cliente,
  id: 'cliente-2',
  name: 'Bodega Norte',
  lat: null,
  lng: null,
};

describe('ClientesStore', () => {
  let repo: ClienteRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const setup = () => {
    repo = { list: vi.fn(() => of<ClienteLogistico[]>([cliente, sinUbicacion])) };
    TestBed.configureTestingModule({
      providers: [
        ClientesStore,
        { provide: CLIENTE_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(ClientesStore);
  };
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar clientes y derivar marcadores y contadores', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.clientes()).toHaveLength(2));
    expect(store.selectedCliente()?.id).toBe('cliente-1');
    expect(store.totalClientes()).toBe(2);
    expect(store.geolocatedCount()).toBe(1);
    expect(store.mapMarkers()).toHaveLength(1);
    expect(store.mapMarkers()[0]).toMatchObject({ id: 'cliente-1', lat: 12.13, lng: -86.25 });
  });

  it('debe buscar y seleccionar clientes', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.clientes()).toHaveLength(2));
    store.setQuery('bodega');
    expect(store.filteredClientes().map((c) => c.id)).toEqual(['cliente-2']);
    store.setQuery('');
    store.selectCliente('cliente-2');
    expect(store.selectedCliente()?.id).toBe('cliente-2');
  });

  it('debe registrar el error de carga', async () => {
    const store = setup();
    vi.mocked(repo.list).mockReturnValue(throwError(() => new Error('sin clientes')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('sin clientes'));
    expect(notification.showError).toHaveBeenCalledWith('sin clientes');
  });
});
