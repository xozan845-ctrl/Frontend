import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Company,
  CompanyProfileData,
  CompanySeller,
  CompanyType,
  CreateCompanyData,
  CreateCompanySellerData,
  LogisticsMode,
  SellerAvatar,
} from '../models/company.model';

/** Puerto de gestión de empresas (Core Engine, `/api/v1/empresas`). */
export interface CompanyRepository {
  /** Crea la empresa del empresario autenticado (`POST /empresas`). */
  create(data: CreateCompanyData): Observable<Company>;
  /**
   * Obtiene una empresa visible para el miembro autenticado
   * (`GET /empresas/:id`); acepta UUID o slug actual/anterior.
   */
  getById(id: string): Observable<Company>;
  /** Actualiza los metadatos comerciales/fiscales y el logo (`PATCH /empresas/:id/perfil`). */
  updateProfile(id: string, data: CompanyProfileData): Observable<Company>;
  /** Cambia el slug público; los anteriores redirigen 301 (`PATCH /empresas/:id/slug`). */
  updateSlug(id: string, slug: string): Observable<Company>;
  /** Clasifica la empresa (`PATCH /empresas/:id/tipo`). */
  updateType(id: string, type: CompanyType): Observable<Company>;
  /** Cambia la modalidad logística (`PATCH /empresas/:id/logistica`). */
  updateLogistics(id: string, mode: LogisticsMode): Observable<Company>;
  /** Crea un vendedor dentro de la empresa (`POST /empresas/:id/vendedores`). */
  createSeller(id: string, data: CreateCompanySellerData): Observable<CompanySeller>;
  /** Asocia o quita el avatar del vendedor (`PATCH /usuarios/:id/avatar`). */
  updateSellerAvatar(sellerId: string, avatarObjectId: string | null): Observable<SellerAvatar>;
}

export const COMPANY_REPOSITORY = new InjectionToken<CompanyRepository>('CompanyRepository');
