import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import PedidosComponent from './pedidos.component';
import { PedidosStore } from '../../state/pedidos/pedidos.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { Pedido } from '../../models/pedido.model';

const pedido: Pedido = {
  id: 'pedido-1',
  cliente: 'Farmacia Central',
  address: 'Calle 1',
  lat: 12.13,
  lng: -86.25,
  status: 'en_camino',
  routeId: 'ruta-1',
  notes: 'Nota',
  createdAt: '2026-10-23T09:00:00.000Z',
  updatedAt: '2026-10-23T10:00:00.000Z',
};

describe('PedidosComponent', () => {
  const pedidos = signal<Pedido[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const selectedPedidoId = signal<string | null>(null);
  const statusFilter = signal<string | null>(null);
  const savingId = signal<string | null>(null);
  const store = {
    pedidos: pedidos.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    selectedPedidoId: selectedPedidoId.asReadonly(),
    statusFilter: statusFilter.asReadonly(),
    savingId: savingId.asReadonly(),
    filteredPedidos: computed(() => {
      const status = statusFilter();
      return status ? pedidos().filter((p) => p.status === status) : pedidos();
    }),
    selectedPedido: computed(() => pedidos().find((p) => p.id === selectedPedidoId()) ?? null),
    totalPedidos: computed(() => pedidos().length),
    openCount: computed(
      () => pedidos().filter((p) => ['pendiente', 'asignado'].includes(p.status)).length,
    ),
    inTransitCount: computed(() => pedidos().filter((p) => p.status === 'en_camino').length),
    deliveredCount: computed(() => pedidos().filter((p) => p.status === 'entregado').length),
    load: vi.fn(),
    selectPedido: vi.fn((id: string | null) => selectedPedidoId.set(id)),
    setStatusFilter: vi.fn((value: string | null) => statusFilter.set(value)),
    changeStatus: vi.fn(),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [PedidosComponent],
      providers: [
        { provide: PedidosStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PedidosComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    pedidos.set([]);
    loading.set(false);
    error.set(null);
    selectedPedidoId.set(null);
    statusFilter.set(null);
    savingId.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar los pedidos al entrar', async () => {
    await setup();
    expect(store.load).toHaveBeenCalled();
  });

  it('debe mostrar la lista, los contadores y el detalle', async () => {
    pedidos.set([pedido]);
    selectedPedidoId.set('pedido-1');
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('[data-testid="pedido-row"]')).toHaveLength(1);
    expect(host.querySelector('[data-testid="pedido-detail"]')).not.toBeNull();
    expect(host.textContent).toContain('Farmacia Central');
    expect(host.querySelector('[data-testid="pedidos-total"]')?.textContent).toContain('1');
  });

  it('debe filtrar y cambiar el estado de un pedido', async () => {
    pedidos.set([pedido]);
    selectedPedidoId.set('pedido-1');
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const filter = host.querySelector('[data-testid="pedidos-status-filter"]') as HTMLSelectElement;
    filter.value = 'entregado';
    filter.dispatchEvent(new Event('change'));
    expect(store.setStatusFilter).toHaveBeenCalledWith('entregado');

    const select = host.querySelector('[data-testid="pedido-target-status"]') as HTMLSelectElement;
    select.value = 'entregado';
    select.dispatchEvent(new Event('change'));
    const reason = host.querySelector('[data-testid="pedido-reason"]') as HTMLInputElement;
    reason.value = 'Recibido';
    reason.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (host.querySelector('[data-testid="pedido-save"]') as HTMLButtonElement).click();
    expect(store.changeStatus).toHaveBeenCalledWith({
      id: 'pedido-1',
      status: 'entregado',
      reason: 'Recibido',
    });
  });

  it('debe mostrar estados de carga, vacío y error', async () => {
    loading.set(true);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="pedidos-empty"]')).not.toBeNull();
    error.set('No se pudieron cargar los pedidos.');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="pedidos-error"]')).not.toBeNull();
  });
});
