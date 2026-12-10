import type { Review } from '../../models/review.model';

export interface ReviewSummary {
  average: number;
  count: number;
}

export interface ReviewsState {
  byProduct: Record<string, Review[]>;
  summaries: Record<string, ReviewSummary>;
  loading: boolean;
}
