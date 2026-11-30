import { useContentTranslation } from '../../../shared/translation/useContentTranslation';
import type { TranslationItem } from '../../../shared/translation/service';

export function usePostTranslation(postId: number | undefined, title: string, content: string, revision?: string | null) {
  const items: TranslationItem[] = postId ? [
    { contentType: 'POST', contentId: postId, field: 'TITLE' },
    { contentType: 'POST', contentId: postId, field: 'CONTENT' },
  ] : [];
  return useContentTranslation(items, [title, content], revision);
}

export function useCommentTranslation(id: number | undefined, content: string) {
  return useContentTranslation(id ? [{ contentType: 'COMMENT', contentId: id, field: 'CONTENT' }] : [], [content]);
}
