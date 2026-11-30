import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../../app/testing/testProviders';
import { mockTranslationApi } from '../../../../app/testing/mockTranslationApi';
import PlaceNameTranslation from '../PlaceNameTranslation';

afterEach(() => jest.restoreAllMocks());
test('서버 장소 이름 번역을 표시하고 원래 이름으로 전환한다', async () => {
  mockTranslationApi(() => 'Palace');
  const view = await renderWithProviders(<PlaceNameTranslation placeId={17} original="궁궐" />, { language: 'en' });
  const translated = await screen.findByLabelText('Palace');
  await view.user.longPress(translated);
  await view.user.press(screen.getByText('Show original'));
  expect(screen.getByLabelText('궁궐')).toBeVisible();
});
