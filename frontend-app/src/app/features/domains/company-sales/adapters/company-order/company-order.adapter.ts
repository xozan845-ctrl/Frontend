import type { Order, OrderResponse } from '../../../orders/public-api';
import {
  adaptOrderFromBackend as adaptSharedOrder,
  adaptOrdersFromBackend as adaptSharedOrders,
} from '@domains/orders/public-api';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';

function toCompanyOrder(order: Order): OrderResponse {
  return {
    id: order.id,
    orderNumber: order.number,
    status: order.status,
    total: order.total,
    createdAt: order.createdAt,
    ...(order.storeId ? { storeId: order.storeId } : {}),
    ...(order.buyerId ? { buyerId: order.buyerId } : {}),
    ...(order.paymentMethod ? { paymentMethod: order.paymentMethod } : {}),
    ...(order.commission !== undefined ? { commission: order.commission } : {}),
    ...(order.lines.length > 0
      ? {
          items: order.lines.map((line) => ({
            ofertaId: line.productId,
            sku: line.sku,
            name: line.name,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            storeId: line.storeId ?? order.storeId ?? '',
          })),
        }
      : {}),
  };
}

/** Normaliza `GET /orders/empresa` con el adaptador compartido de pedidos. */
export function adaptCompanyOrdersFromBackend(response: unknown): OrderResponse[] {
  return adaptSharedOrders(response).map((order) => toCompanyOrder(order));
}

/** Normaliza la orden creada por `POST /orders/empresa`. */
export function adaptCompanyOrderFromBackend(response: unknown): OrderResponse | null {
  const order = adaptSharedOrder(unwrapApiSingleResponse<unknown>(response));
  return order ? toCompanyOrder(order) : null;
}
