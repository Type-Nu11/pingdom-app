import React from 'react';
import { Text } from 'react-native';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../../app/testing/testProviders';
import { mockTranslationApi } from '../../../../app/testing/mockTranslationApi';
import { usePostTranslation } from '../../hooks/useCommunityTranslation';

afterEach(() => jest.restoreAllMocks());
function Card() {
  const translation = usePostTranslation(9, '원제', '원문');
  return <Text>{translation.texts.join(' / ')}</Text>;
}
test('renders originals while loading and preserves only the failed field on partial success', async () => {
  mockTranslationApi(item => item.field === 'TITLE' ? 'Title' : null);
  await renderWithProviders(<Card />, { language: 'en' });
  expect(screen.getByText('원제 / 원문')).toBeVisible();
  expect(await screen.findByText('Title / 원문')).toBeVisible();
});
