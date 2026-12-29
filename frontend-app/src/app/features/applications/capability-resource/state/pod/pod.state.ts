import type { ResourceRow } from '../../models/resource-config.model';

/** Resumen de envío mostrado en el selector de POD. */
export interface PodShipment {
  id: string;
  guia: string;
  orderId: string;
  status: string;
  podRegistered: boolean;
  podReceptor: string | null;
}

export interface PodState {
  loadingShipments: boolean;
  shipments: readonly PodShipment[];
  selectedShipmentId: string | null;
  uploading: boolean;
  saving: boolean;
  error: string | null;
  success: string | null;
}

export function adaptPodShipment(row: ResourceRow): PodShipment | null {
  const id = row['id'];
  if (typeof id !== 'string' || !id.trim()) return null;
  const texto = (key: string): string => {
    const value = row[key];
    return typeof value === 'string' ? value : '';
  };
  const podReceptor = texto('pod_receptor');
  const podRegistered = Boolean(podReceptor) || Boolean(texto('pod_capturado_en'));
  return {
    id,
    guia: texto('guia') || id,
    orderId: texto('order_id'),
    status: texto('estado') || 'en_preparacion',
    podRegistered,
    podReceptor: podReceptor || null,
  };
}
