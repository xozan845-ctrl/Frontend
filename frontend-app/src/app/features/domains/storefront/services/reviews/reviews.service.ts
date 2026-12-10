import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import type { CreateReviewInput, Review, ReviewPage } from '../../models/review.model';
import type { ReviewRepository } from '../../repositories/review.repository';

/** Reseñas públicas del storefront y creación por el comprador. */
@Injectable({ providedIn: 'root' })
export class ReviewsService implements ReviewRepository {
  private readonly http = inject(HttpClient);

  listPublic(itemId: string, page: number, limit: number): Observable<ReviewPage> {
    return this.http
      .get<unknown>(
        `${environment.apiUrl}${environment.apiConfig.endpoints.storeReviews}/${encodeURIComponent(itemId)}/resenas`,
        { params: { pagina: page, limite: limit } },
      )
      .pipe(
        switchMap((response) =>
          import('../../adapters/reviews/reviews.adapter').then((module) =>
            module.adaptReviewPageFromBackend(response),
          ),
        ),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar.'))),
        ),
      );
  }

  create(input: CreateReviewInput): Observable<Review> {
    return this.http
      .post<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.buyerReviews}`, {
        item_id: input.itemId,
        order_id: input.orderId ?? undefined,
        calificacion: input.rating,
        titulo: input.title ?? '',
        comentario: input.comment,
      })
      .pipe(
        switchMap((response) =>
          import('../../adapters/reviews/reviews.adapter').then((module) => {
            const review = module.adaptReviewFromBackend(response);
            if (!review) throw new Error('Reseña inválida.');
            return review;
          }),
        ),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo publicar.'))),
        ),
      );
  }
}
