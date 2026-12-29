/** Cliente de logística de campo (`field.clientes`). */
export interface ClienteLogistico {
  id: string;
  name: string;
  type: string;
  email: string;
  phone: string;
  address: string;
  lat: number | null;
  lng: number | null;
  createdAt: string;
}

const TYPE_LABELS: Readonly<Record<string, string>> = {
  particular: 'Particular',
  minorista: 'Minorista',
  mayorista: 'Mayorista',
  corporativo: 'Corporativo',
};

export function clienteTypeLabel(type: string | undefined | null): string {
  if (!type) return '—';
  return TYPE_LABELS[type] ?? type;
}

export function clienteHasLocation(cliente: ClienteLogistico): boolean {
  return cliente.lat !== null && cliente.lng !== null;
}
