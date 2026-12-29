import type { ResourceRow } from '../../models/resource-config.model';

/** Resumen de envío mostrado en el selector de POD. */
export interface PodShipment {
  id: string;
  guia: string;
  orderId: string;
  status: string;
  podRegistered: boolean;
  podReceptor: string | null;
  podNotas: string;
  podPhotoId: string | null;
  podSignatureId: string | null;
  podCapturedAt: string | null;
}

export interface PodState {
  loadingShipments: boolean;
  shipments: readonly PodShipment[];
  selectedShipmentId: string | null;
  uploading: boolean;
  saving: boolean;
  error: string | null;
  success: string | null;
  downloadingId: string | null;
  downloadUrl: string | null;
}

export function adaptPodShipment(row: ResourceRow): PodShipment | null {
  const id = row['id'];
  if (typeof id !== 'string' || !id.trim()) return null;
  const texto = (key: string): string => {
    const value = row[key];
    return typeof value === 'string' ? value : '';
  };
  const podReceptor = texto('pod_receptor');
  const podNotas = texto('pod_notas');
  const podPhotoId = texto('pod_foto_objeto_id');
  const podSignatureId = texto('pod_firma_objeto_id');
  const podCapturedAt = texto('pod_capturado_en');
  const podRegistered = Boolean(podReceptor) || Boolean(podCapturedAt);
  return {
    id,
    guia: texto('guia') || id,
    orderId: texto('order_id'),
    status: texto('estado') || 'en_preparacion',
    podRegistered,
    podReceptor: podReceptor || null,
    podNotas,
    podPhotoId: podPhotoId || null,
    podSignatureId: podSignatureId || null,
    podCapturedAt: podCapturedAt || null,
  };
}
