import type { ClienteLogistico } from '../../models/cliente.model';

export interface ClientesState {
  clientes: ClienteLogistico[];
  loading: boolean;
  error: string | null;
  query: string;
  selectedClienteId: string | null;
}
