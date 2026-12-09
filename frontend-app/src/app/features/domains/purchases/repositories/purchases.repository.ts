import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CreateSupplierInput, Supplier } from '../models/purchase.model';

/** Contrato HTTP de proveedores de compras (`/comercio/proveedores`). */
export interface PurchasesRepository {
  listSuppliers(): Observable<Supplier[]>;
  createSupplier(input: CreateSupplierInput): Observable<Supplier>;
  removeSupplier(id: string): Observable<void>;
}

/** Token de inyección del repositorio de compras. */
export const PURCHASES_REPOSITORY = new InjectionToken<PurchasesRepository>('PURCHASES_REPOSITORY');
