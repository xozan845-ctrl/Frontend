import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CreateSupplierInput,
  PurchaseDocumentSettings,
  PurchaseOrder,
  PurchaseRecord,
  Supplier,
} from '../models/purchase.model';

/** Contrato HTTP de compras, órdenes, proveedores y documentos. */
export interface PurchasesRepository {
  listSuppliers(): Observable<Supplier[]>;
  createSupplier(input: CreateSupplierInput): Observable<Supplier>;
  removeSupplier(id: string): Observable<void>;

  listPurchases(): Observable<PurchaseRecord[]>;
  createPurchase(record: PurchaseRecord): Observable<PurchaseRecord>;
  createDirectPurchase(record: PurchaseRecord): Observable<PurchaseRecord>;
  createNewProductPurchase(record: PurchaseRecord): Observable<PurchaseRecord>;
  cancelPurchase(id: string): Observable<PurchaseRecord>;
  removePurchase(id: string): Observable<void>;

  listOrders(): Observable<PurchaseOrder[]>;
  createOrder(order: PurchaseOrder): Observable<PurchaseOrder>;
  convertOrder(id: string): Observable<PurchaseOrder>;
  cancelOrder(id: string): Observable<PurchaseOrder>;

  getDocumentSettings(): Observable<PurchaseDocumentSettings>;
  saveDocumentSettings(settings: PurchaseDocumentSettings): Observable<PurchaseDocumentSettings>;
}

/** Token de inyección del repositorio de compras. */
export const PURCHASES_REPOSITORY = new InjectionToken<PurchasesRepository>('PURCHASES_REPOSITORY');
