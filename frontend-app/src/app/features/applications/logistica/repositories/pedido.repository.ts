import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Pedido } from '../models/pedido.model';

/** Puerto de pedidos de logística de campo (`/field/pedidos`). */
export interface PedidoRepository {
  list(): Observable<Pedido[]>;
  changeStatus(id: string, status: string, reason?: string): Observable<Pedido>;
}

export const PEDIDO_REPOSITORY = new InjectionToken<PedidoRepository>('PedidoRepository');
