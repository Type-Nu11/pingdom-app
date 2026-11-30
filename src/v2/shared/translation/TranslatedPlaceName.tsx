import React from 'react';
import type { AccessibilityActionEvent } from 'react-native';
import type { PlaceField } from './service';
import { useContentTranslation } from './useContentTranslation';
import ContentTranslationActions from './ContentTranslationActions';

type TextActions = Partial<{
  onLongPress: () => void;
  accessibilityHint: string;
  accessibilityActions: { name: 'longpress'; label: string }[];
  onAccessibilityAction: (event: AccessibilityActionEvent) => void;
}>;
type Props = {
  name: string;
  placeId?: number | null;
  field?: PlaceField;
  children: (text: string, actions: TextActions) => React.ReactNode;
};

export default function TranslatedPlaceName({ name, placeId, field = 'NAME', children }: Props) {
  const translation = useContentTranslation(placeId ? [{ contentType: 'PLACE', contentId: placeId, field }] : [], [name]);
  return <>{children(translation.texts[0], translation.textActions)}<ContentTranslationActions translation={translation} /></>;
}
