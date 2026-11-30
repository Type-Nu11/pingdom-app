import React from 'react';
import { Text } from 'react-native';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { mockTranslationApi } from '../../../app/testing/mockTranslationApi';
import { createTestWrapper, renderWithProviders } from '../../../app/testing/testProviders';
import TranslatedPlaceName from '../TranslatedPlaceName';

afterEach(() => jest.restoreAllMocks());
test('unsupported app locale preserves originals without issuing a request', async () => {
  const request = mockTranslationApi(() => 'unexpected');
  await renderWithProviders(<TranslatedPlaceName placeId={1} name="서울">{name => <Text>{name}</Text>}</TranslatedPlaceName>, { language: 'pt-BR' });
  expect(screen.getByText('서울')).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});

test('a missing endpoint leaves the original visible; a later remount can retry', async () => {
  const request = mockTranslationApi(() => 'Seoul');
  request.mockRejectedValueOnce(new Error('404'));
  const { queryClient, wrapper } = await createTestWrapper({ language: 'en' });
  const title = <TranslatedPlaceName placeId={1} name="서울">{name => <Text>{name}</Text>}</TranslatedPlaceName>;
  const first = await render(title, { wrapper });
  await waitFor(() => expect(queryClient.getQueryCache().getAll()[0]?.state.status).toBe('error'));
  expect(screen.getByText('서울')).toBeVisible();
  await first.unmount();
  const second = await render(title, { wrapper });
  expect(await screen.findByText('Seoul')).toBeVisible();
  await second.unmount();
  await render(title, { wrapper });
  expect(screen.getByText('Seoul')).toBeVisible();
  expect(request).toHaveBeenCalledTimes(2);
});

test('a slow response for the previous place cannot replace the selected place', async () => {
  const request = mockTranslationApi(() => 'New place');
  let finish!: (result: unknown) => void;
  request.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const title = (id: number) => <TranslatedPlaceName placeId={id} name={'장소' + id}>{name => <Text>{name}</Text>}</TranslatedPlaceName>;
  const view = await renderWithProviders(title(1), { language: 'en' });
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  await view.rerender(title(2));
  expect(await screen.findByText('New place')).toBeVisible();
  await act(async () => finish({ targetLanguage: 'en', items: [
    { contentType: 'PLACE', contentId: 1, field: 'NAME', status: 'TRANSLATED', text: 'Old place' },
  ] }));
  expect(screen.queryByText('Old place')).toBeNull();
  expect(screen.getByText('New place')).toBeVisible();
});

test('switching app language preserves the server distinction between simplified and traditional Chinese', async () => {
  const request = mockTranslationApi((_item, language) => language === 'zh-TW' ? '臺北' : '台北');
  const { i18n, wrapper } = await createTestWrapper({ language: 'zh-CN' });
  await render(<TranslatedPlaceName placeId={9} name="타이베이">{name => <Text>{name}</Text>}</TranslatedPlaceName>, { wrapper });
  expect(await screen.findByText('台北')).toBeVisible();
  await act(async () => { await i18n.changeLanguage('zh-TW'); });
  expect(await screen.findByText('臺北')).toBeVisible();
  expect(request.mock.calls.map(([, body]) => (body as { targetLanguage: string }).targetLanguage)).toEqual(['zh-CN', 'zh-TW']);
});
