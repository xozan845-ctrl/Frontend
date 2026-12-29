import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { CambioPersonal, FieldEmployee, NuevoPersonal } from '../models/personal.model';

/** Puerto de personal de logística de campo (`/field/personal`). */
export interface PersonalRepository {
  list(): Observable<FieldEmployee[]>;
  create(input: NuevoPersonal): Observable<FieldEmployee>;
  update(id: string, input: CambioPersonal): Observable<FieldEmployee>;
  remove(id: string): Observable<void>;
}

export const PERSONAL_REPOSITORY = new InjectionToken<PersonalRepository>('PersonalRepository');
