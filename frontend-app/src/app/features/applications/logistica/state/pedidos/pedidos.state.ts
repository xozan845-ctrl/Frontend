import type { Pedido } from '../../models/pedido.model';

export interface PedidosState {
  pedidos: Pedido[];
  loading: boolean;
  error: string | null;
  selectedPedidoId: string | null;
  statusFilter: string | null;
  savingId: string | null;
}
