import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  StoreContentInput,
  StoreDataInput,
  StorePersonalizationInput,
  VendorStoreProfile,
} from '../models/vendor-store-profile.model';

/** Puerto del perfil de la tienda del vendedor. */
export interface VendorStoreProfileRepository {
  getProfile(): Observable<VendorStoreProfile>;
  updateSlug(storeId: string, slug: string): Observable<VendorStoreProfile>;
  updateData(storeId: string, data: StoreDataInput): Observable<VendorStoreProfile>;
  updateContent(storeId: string, content: StoreContentInput): Observable<VendorStoreProfile>;
  updatePersonalization(
    storeId: string,
    data: StorePersonalizationInput,
  ): Observable<VendorStoreProfile>;
}

export const VENDOR_STORE_PROFILE_REPOSITORY = new InjectionToken<VendorStoreProfileRepository>(
  'VENDOR_STORE_PROFILE_REPOSITORY',
);
