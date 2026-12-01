import { useContentTranslation } from './useContentTranslation';

export function usePlaceReviewTranslation(reviewId: number | undefined, content: string) {
  return useContentTranslation(
    reviewId ? [{ contentType: 'PLACE_REVIEW', contentId: reviewId, field: 'CONTENT' }] : [],
    [content],
  );
}
