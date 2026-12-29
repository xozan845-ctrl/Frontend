/** Zona de cobertura logística (`logistics.zonas`). */
export interface Zona {
  id: string;
  companyId: string;
  businessId: string | null;
  nombre: string;
  codigo: string;
  color: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NuevaZonaInput {
  nombre: string;
  codigo: string;
  color?: string | null;
  negocioId?: string | null;
}

export interface CambioZonaInput {
  nombre?: string;
  codigo?: string;
  color?: string | null;
  activo?: boolean;
}

export type ZonaStatusFilter = 'all' | 'activa' | 'inactiva';

export function zonaStatusLabel(activo: boolean): string {
  return activo ? 'Activa' : 'Inactiva';
}
