export interface Review {
  id: string;
  productId: string | number;
  authorName: string;
  rating: number; // 1-5
  title?: string;
  comment: string;
  date: string; // ISO string
  verifiedPurchase?: boolean;
}

/** Página pública de reseñas de un producto. */
export interface ReviewPage {
  items: Review[];
  total: number;
  average: number;
}

/** Alta de reseña del comprador (`POST /comprador/resenas`). */
export interface CreateReviewInput {
  itemId: string;
  rating: number;
  comment: string;
  title?: string;
  orderId?: string | null;
}
