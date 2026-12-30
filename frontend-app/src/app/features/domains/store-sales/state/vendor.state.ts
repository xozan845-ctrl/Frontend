import type {
  PosClient,
  OrderDraftInfo,
  OrderDraftLine,
  OrderStatus,
  VendorOrder,
  VendorProduct,
} from '../models/vendor-order.model';
import type { VendorOffer } from '../models/vendor-offer.model';
import type { CatalogProduct } from '@domains/catalog/public-api';

export interface ClientSearchState {
  query: string;
  results: PosClient[];
  loading: boolean;
  error: string | null;
  creating: boolean;
  /** Cliente recién creado; el contenedor lo selecciona y luego lo reconoce. */
  lastCreated: PosClient | null;
}

export interface OrderDraftState {
  client: PosClient | null;
  info: OrderDraftInfo;
  lines: OrderDraftLine[];
  discountPercent: number;
  observations: string;
  submitting: boolean;
  error: string | null;
  /** Último pedido registrado con éxito; la pantalla lo usa para refrescar recientes. */
  lastCreatedOrder: VendorOrder | null;
}

export interface VendorCatalogState {
  products: VendorProduct[];
  loading: boolean;
  error: string | null;
  /** Término del buscador del POS (por nombre o código). */
  query: string;
  /** Categoría activa; `null` = todas. */
  category: string | null;
}

export interface VendorOrdersUiState {
  /** Modo "en vivo": sondeo activo que se pausa con la pestaña oculta. */
  live: boolean;
  /** Filtro por estado de la lista completa; `null` equivale a "Todas". */
  statusFilter: OrderStatus | null;
}

/** KPIs del inicio del panel: venta de hoy y trabajo por atender. */
export interface VendorTodayKpis {
  /** Suma de los pedidos creados hoy, sin contar cancelados. */
  soldToday: number;
  /** Pedidos creados hoy (cualquier estado). */
  ordersToday: number;
  /** Pedidos pendientes por atender (histórico cargado). */
  pending: number;
  /** Pedidos en proceso (histórico cargado). */
  inProgress: number;
}

export interface VendorOffersState {
  offers: VendorOffer[];
  /** Catálogo disponible para publicar ofertas desde la página de Ofertas. */
  products: CatalogProduct[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  loading: boolean;
  loadingProducts: boolean;
  publishing: boolean;
  /** Oferta cuyo precio de reventa se está guardando; deshabilita solo su fila. */
  savingId: string | null;
  error: string | null;
}
