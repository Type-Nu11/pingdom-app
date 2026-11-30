import React, { useEffect } from 'react';
import { View, useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';
import { useTheme } from 'styled-components/native';
import { Text } from '../../../shared/components/Typography';
import { useContentTranslation } from '../../../shared/translation/useContentTranslation';
import ContentTranslationActions from '../../../shared/translation/ContentTranslationActions';
import type { TranslationDisplayState } from './TranslationAttribution';

type Props = {
  original: string;
  placeId?: number;
  nameStyle?: StyleProp<TextStyle>;
  maxNameLength?: number;
  titleMinHeight?: number;
  onNamePress?: () => void;
  category?: React.ReactNode;
  inlineCategory?: boolean;
  onTranslationChange?: (state: TranslationDisplayState) => void;
};

export default function PlaceNameTranslation({ original, placeId, nameStyle, maxNameLength, titleMinHeight = 62,
  onNamePress, category, inlineCategory, onTranslationChange }: Props) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const translation = useContentTranslation(placeId ? [{ contentId: placeId, contentType: 'PLACE', field: 'NAME' }] : [], [original]);
  const translated = translation.machineTranslated;
  useEffect(() => { onTranslationChange?.({ original, translated }); }, [original, translated, onTranslationChange]);
  const fullName = translation.texts[0];
  const characters = Array.from(fullName);
  const label = maxNameLength && characters.length > maxNameLength ? characters.slice(0, maxNameLength).join('') + '…' : fullName;
  return <View testID="place-name-translation" style={{ minWidth: 0 }}>
    <View testID="place-name-translation-header" style={{ flexDirection: 'row', alignItems: 'center', minHeight: titleMinHeight * fontScale }}>
      <Text {...translation.textActions} testID="place-name-translation-title" accessibilityLabel={fullName}
        onPress={onNamePress} numberOfLines={maxNameLength ? 1 : undefined}
        style={[{ color: colors.textStrong, fontSize: 21, lineHeight: 27 }, nameStyle, { flex: 1, minWidth: 0 }]}>
        {label}{inlineCategory && category ? <> {category}</> : null}
      </Text>
    </View>
    {!inlineCategory && category}
    <ContentTranslationActions translation={translation} />
  </View>;
}
