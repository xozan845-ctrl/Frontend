import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { AuthResponse } from '@domains/session/public-api';
import type { Business, CreateBusiness } from '../models/business.model';
import type { BusinessManifest } from '../models/business-manifest.model';

export interface BusinessRepository {
  loadAvailableBusinesses(): Observable<Business[]>;
  loadCompanyBusinesses(companyId: string): Observable<Business[]>;
  loadManifest(companyId: string, businessId: string): Observable<BusinessManifest>;
  selectBusiness(refreshToken: string, businessId: string): Observable<AuthResponse>;
  createBusiness(companyId: string, draft: CreateBusiness): Observable<Business>;
}

export const BUSINESS_REPOSITORY = new InjectionToken<BusinessRepository>('BusinessRepository');
