import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CreateReviewInput, Review, ReviewPage } from '../models/review.model';

/** Puerto de reseñas públicas y del comprador. */
export interface ReviewRepository {
  listPublic(itemId: string, page: number, limit: number): Observable<ReviewPage>;
  create(input: CreateReviewInput): Observable<Review>;
}

export const REVIEW_REPOSITORY = new InjectionToken<ReviewRepository>('REVIEW_REPOSITORY');
