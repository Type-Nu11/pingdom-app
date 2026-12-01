import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueries, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { AccessibilityActionEvent } from 'react-native';
import { contentTranslationResources } from './copy';
import { normalizeSupportedLanguage } from '../i18n/language';
import { createTranslationBatcher, type TranslationItem } from './service';

const batchers = new WeakMap<QueryClient, ReturnType<typeof createTranslationBatcher>>();

export function useContentTranslation(items: readonly TranslationItem[], originals: readonly string[], revision?: string | null) {
  const { i18n } = useTranslation();
  const language = normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language);
  const copy = contentTranslationResources[language ?? 'en'];
  const client = useQueryClient();
  const key = JSON.stringify([language, items, originals, revision]);
  const [originalKey, setOriginalKey] = useState<string | null>(null);
  const [dialogKey, setDialogKey] = useState<string | null>(null);
  const enabled = items.map((item, i) => Boolean(language && language !== 'pt-BR' &&
    Number.isSafeInteger(item.contentId) && item.contentId > 0 && originals[i]?.trim()));
  const results = useQueries({ queries: items.map((item, i) => ({
    queryKey: ['contentTranslation', language, item.contentType, item.contentId, item.field, originals[i], revision ?? null],
    enabled: enabled[i],
    staleTime: 300_000,
    retry: false,
    queryFn: ({ signal }: { signal: AbortSignal }) => {
      let batch = batchers.get(client);
      if (!batch) {
        batch = createTranslationBatcher();
        batchers.set(client, batch);
      }
      return batch(language!, item, signal);
    },
  })) });
  const translated = results.some((r, i) => r.data?.text && r.data.text !== originals[i]);
  const show = translated && originalKey !== key;
  const busy = results.some(r => r.isFetching);
  const hasText = enabled.some(Boolean);
  const failed = results.filter(r => r.isError || r.data?.status === 'NOT_FOUND');
  function retryFailed() {
    failed.forEach(r => { void r.refetch(); });
    setDialogKey(null);
  }
  function displayPhase() {
    if (translated) return show ? 'translated' : 'original';
    if (busy) return 'checking';
    if (results.some(r => r.isError || r.isPaused || r.data?.status === 'NOT_FOUND')) return 'failed';
    return 'sameLanguage';
  }
  return {
    phase: displayPhase(), busy, hasText,
    retryFailed: translated && failed.length ? retryFailed : undefined,
    machineTranslated: show && results.some(r => r.data?.status === 'TRANSLATED'),
    open: dialogKey === key,
    onClose: () => setDialogKey(null),
    texts: originals.map((text, i) => show ? results[i]?.data?.text || text : text),
    textActions: hasText ? {
      onLongPress: () => setDialogKey(key), accessibilityHint: copy.hint,
      accessibilityActions: [{ name: 'longpress' as const, label: copy.title }],
      onAccessibilityAction: (event: AccessibilityActionEvent) => {
        if (event.nativeEvent.actionName === 'longpress') setDialogKey(key);
      },
    } : {},
    onPress: () => {
      if (translated) setOriginalKey(show ? key : null);
      else retryFailed();
      setDialogKey(null);
    },
  };
}
