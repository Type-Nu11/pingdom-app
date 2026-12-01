import React from 'react';
import { Button, Text } from 'react-native';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../../app/testing/testProviders';
import { mockTranslationApi } from '../../../../app/testing/mockTranslationApi';
import { usePostTranslation } from '../../hooks/useCommunityTranslation';

afterEach(() => jest.restoreAllMocks());
function Card() {
  const translation = usePostTranslation(9, '원제', '원문');
  return <><Text>{translation.texts.join(' / ')}</Text>
    {translation.retryFailed && <Button title="Retry" onPress={translation.retryFailed} />}
  </>;
}
test('renders originals while loading and preserves only the failed field on partial success', async () => {
  mockTranslationApi(item => item.field === 'TITLE' ? 'Title' : null);
  await renderWithProviders(<Card />, { language: 'en' });
  expect(screen.getByText('원제 / 원문')).toBeVisible();
  expect(await screen.findByText('Title / 원문')).toBeVisible();
});

test('재시도하면 성공한 제목을 유지하고 실패한 본문만 다시 요청한다', async () => {
  let ready = false;
  const request = mockTranslationApi(item => item.field === 'TITLE' ? 'Title' : ready ? 'Body' : null);
  const view = await renderWithProviders(<Card />, { language: 'en' });
  expect(await screen.findByText('Title / 원문')).toBeVisible();
  ready = true;
  await view.user.press(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Title / Body')).toBeVisible();
  expect(request.mock.calls.at(-1)?.[1]).toMatchObject({ items: [{ field: 'CONTENT' }] });
});
