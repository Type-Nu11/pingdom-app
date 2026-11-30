import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from '../components/Typography';
import { contentTranslationResources } from './copy';
import { normalizeSupportedLanguage } from '../i18n/language';

export function TranslationAttributionBadge() {
  const { i18n } = useTranslation();
  const copy = contentTranslationResources[normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language) ?? 'en'];
  return <Text>{copy.title} · Qwen</Text>;
}
