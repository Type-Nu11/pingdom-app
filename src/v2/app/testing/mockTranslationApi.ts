import * as client from '../../shared/api/apiClient';
import type { TranslationItem } from '../../shared/translation/service';

export function mockTranslationApi(textFor: (item: TranslationItem, language: string) => string | null) {
  jest.spyOn(client, 'hasApiAccessToken').mockResolvedValue(true);
  return jest.spyOn(client.apiClient, 'post').mockImplementation(async (_path, payload) => {
    const { items, targetLanguage } = payload as { items: TranslationItem[]; targetLanguage: string };
    return { targetLanguage, items: items.map(item => {
      const text = textFor(item, targetLanguage);
      return { ...item, status: text === null ? 'FAILED' : 'TRANSLATED', text };
    }) };
  });
}
