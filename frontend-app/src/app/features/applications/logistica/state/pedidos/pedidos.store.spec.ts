import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { PedidosStore } from './pedidos.store';
import { PEDIDO_REPOSITORY, PedidoRepository } from '../../repositories/pedido.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { Pedido } from '../../models/pedido.model';

const pedido: Pedido = {
  id: 'pedido-1',
  cliente: 'Farmacia Central',
  address: 'Calle 1',
  lat: 12.13,
  lng: -86.25,
  status: 'en_camino',
  routeId: 'ruta-1',
  notes: '',
  createdAt: '2026-10-23T09:00:00.000Z',
  updatedAt: '2026-10-23T10:00:00.000Z',
};

const pending: Pedido = {
  ...pedido,
  id: 'pedido-2',
  cliente: 'Bodega Norte',
  status: 'pendiente',
};

describe('PedidosStore', () => {
  let repo: PedidoRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      list: vi.fn(() => of<Pedido[]>([pedido, pending])),
      changeStatus: vi.fn(() => of<Pedido>({ ...pedido, status: 'entregado' })),
    };
    TestBed.configureTestingModule({
      providers: [
        PedidosStore,
        { provide: PEDIDO_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(PedidosStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar pedidos, seleccionar el primero y derivar contadores', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.pedidos()).toHaveLength(2));
    expect(store.selectedPedido()?.id).toBe('pedido-1');
    expect(store.totalPedidos()).toBe(2);
    expect(store.openCount()).toBe(1);
    expect(store.inTransitCount()).toBe(1);
    expect(store.deliveredCount()).toBe(0);
  });

  it('debe filtrar y seleccionar pedidos', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.pedidos()).toHaveLength(2));
    store.setStatusFilter('pendiente');
    expect(store.filteredPedidos().map((item) => item.id)).toEqual(['pedido-2']);
    store.selectPedido('pedido-2');
    expect(store.selectedPedido()?.id).toBe('pedido-2');
    store.setStatusFilter(null);
    expect(store.filteredPedidos()).toHaveLength(2);
  });

  it('debe cambiar el estado de un pedido', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.pedidos()).toHaveLength(2));
    store.changeStatus({ id: 'pedido-1', status: 'entregado', reason: 'Recibido' });
    await vi.waitFor(() => expect(store.selectedPedido()?.status).toBe('entregado'));
    expect(repo.changeStatus).toHaveBeenCalledWith('pedido-1', 'entregado', 'Recibido');
    expect(notification.showSuccess).toHaveBeenCalledWith('Estado del pedido actualizado.');
  });

  it('debe registrar errores de carga y cambio de estado', async () => {
    const store = setup();
    vi.mocked(repo.list).mockReturnValue(throwError(() => new Error('sin pedidos')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('sin pedidos'));

    vi.mocked(repo.list).mockReturnValue(of<Pedido[]>([pedido]));
    store.load();
    await vi.waitFor(() => expect(store.pedidos()).toHaveLength(1));
    vi.mocked(repo.changeStatus).mockReturnValue(throwError(() => new Error('estado invalido')));
    store.changeStatus({ id: 'pedido-1', status: 'fallido' });
    await vi.waitFor(() => expect(store.error()).toBe('estado invalido'));
    expect(store.savingId()).toBeNull();
  });
});
