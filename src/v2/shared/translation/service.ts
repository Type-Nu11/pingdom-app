import { apiClient, hasApiAccessToken } from '../api/apiClient';

export type PlaceField = 'NAME' | 'ADDRESS' | 'DESCRIPTION' | 'TOURIST_SUMMARY';
export type TranslationItem = { contentId: number } & (
  | { contentType: 'POST'; field: 'TITLE' | 'CONTENT' }
  | { contentType: 'COMMENT'; field: 'CONTENT' }
  | { contentType: 'PLACE'; field: PlaceField }
);
type Result = TranslationItem & {
  status: 'TRANSLATED' | 'LOCALIZED' | 'ORIGINAL' | 'FAILED' | 'NOT_FOUND';
  text: string | null;
};
type DisplayResult = Pick<Result, 'status' | 'text'>;
type BatchRequest = { targetLanguage: string; items: TranslationItem[] };
type BatchResponse = { targetLanguage: string; items: Result[] };

type Pending = {
  item: TranslationItem;
  signal: AbortSignal;
  resolve: (value: DisplayResult | null) => void;
  reject: (reason: unknown) => void;
};

async function send(targetLanguage: string, batch: Pending[]) {
  try {
    // The endpoint requires a JWT; guest screens and expired sessions keep their originals.
    if (!await hasApiAccessToken()) throw new Error('Translation requires a session');
    const items = batch.map(entry => entry.item);
    const response = await apiClient.post<BatchResponse, BatchRequest>(
      '/translations', { targetLanguage, items }, { timeout: 20_000 },
    );
    batch.forEach(({ item, resolve, reject }, index) => {
      const result = response.items?.[index];
      if (response.targetLanguage !== targetLanguage || result?.contentId !== item.contentId ||
          result.contentType !== item.contentType || result.field !== item.field || result.status === 'FAILED') {
        reject(new Error('Translation unavailable'));
      } else {
        const displayText = result.status === 'TRANSLATED' || result.status === 'LOCALIZED' ? result.text : null;
        resolve({ text: displayText, status: result.status });
      }
    });
  } catch (error) {
    batch.forEach(entry => entry.reject(error));
  }
}

/** Queries deduplicate each source version. Collect visible fields for one render before sending. */
export function createTranslationBatcher() {
  const queues = new Map<string, Pending[]>();
  return (language: string, item: TranslationItem, signal: AbortSignal) => new Promise<DisplayResult | null>((resolve, reject) => {
    let pending = queues.get(language);
    if (!pending) {
      pending = [];
      queues.set(language, pending);
      setTimeout(() => {
        const live = (queues.get(language) ?? []).filter(entry => {
          if (!entry.signal.aborted) return true;
          entry.resolve(null);
          return false;
        });
        queues.delete(language);
        for (let offset = 0; offset < live.length; offset += 30) {
          void send(language, live.slice(offset, offset + 30));
        }
      }, 16);
    }
    pending.push({ item, signal, resolve, reject });
  });
}
