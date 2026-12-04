import type { ResourceRow } from '../../models/resource-config.model';

export interface DigitalDeliveriesState {
  orderId: string;
  deliveries: ResourceRow[];
  loading: boolean;
  error: string | null;
}
