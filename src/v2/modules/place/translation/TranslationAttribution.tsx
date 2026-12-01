import React from 'react';
import { View } from 'react-native';
import { TranslationAttributionBadge } from '../../../shared/translation/TranslationAttributionBadge';
import { useHasGroupedTranslations } from '../../../shared/translation/TranslationAttributionGroup';

/** Keep the photo footer the same height before and after translations arrive. */
export default function TranslationAttribution({ testID }: { testID: string }) {
  const visible = useHasGroupedTranslations();
  return <View testID={testID} style={{ minHeight: 24, alignItems: 'center', paddingBottom: 8 }}>
    {visible ? <TranslationAttributionBadge /> : null}
  </View>;
}
