import { apiClient } from '../../api/apiClient';
import { createTranslationBatcher } from '../service';
import { mockTranslationApi } from '../../../app/testing/mockTranslationApi';

afterEach(() => jest.restoreAllMocks());
test('splits 31 visible fields at the server limit; one failed item preserves successful siblings', async () => {
  const post = mockTranslationApi(item => item.contentId === 2 ? null : String(item.contentId));
  const batch = createTranslationBatcher();
  const result = await Promise.allSettled(Array.from({ length: 31 }, (_, i) =>
    batch('en', { contentType: 'POST', contentId: i + 1, field: 'TITLE' }, new AbortController().signal)));
  expect(post).toHaveBeenCalledTimes(2);
  expect(result[0]).toEqual({ status: 'fulfilled', value: { text: '1', status: 'TRANSLATED' } });
  expect(result[1].status).toBe('rejected');
  expect(result[30]).toEqual({ status: 'fulfilled', value: { text: '31', status: 'TRANSLATED' } });
});

test('official localized names are displayable and original or inaccessible fields keep the client original', async () => {
  const post = mockTranslationApi(() => null);
  const first = { contentType: 'PLACE', contentId: 7, field: 'NAME' } as const;
  const second = { contentType: 'PLACE', contentId: 7, field: 'ADDRESS' } as const;
  const third = { contentType: 'PLACE', contentId: 8, field: 'NAME' } as const;
  post.mockResolvedValueOnce({ targetLanguage: 'en', items: [
    { ...first, status: 'LOCALIZED', text: 'Seoul' },
    { ...second, status: 'ORIGINAL', text: 'Address' },
    { ...third, status: 'NOT_FOUND', text: null },
  ] });
  const batch = createTranslationBatcher();
  const results = await Promise.all([first, second, third].map(item => batch('en', item, new AbortController().signal)));
  expect(results).toEqual([
    { status: 'LOCALIZED', text: 'Seoul' }, { status: 'ORIGINAL', text: null }, { status: 'NOT_FOUND', text: null },
  ]);
});

test('guest batches do not send a network request', async () => {
  const post = jest.spyOn(apiClient, 'post');
  const translate = createTranslationBatcher();
  await expect(translate('en', { contentType: 'PLACE', contentId: 1, field: 'NAME' }, new AbortController().signal)).rejects.toThrow('session');
  expect(post).not.toHaveBeenCalled();
});

test('서버가 새 리뷰 타입을 거부해도 대표 주소 번역은 성공한다', async () => {
  const request = mockTranslationApi(() => 'Main Street');
  const batch = createTranslationBatcher();
  request.mockRejectedValueOnce(new Error('INVALID_REQUEST_BODY'));
  const signal = new AbortController().signal;
  const [review, address] = await Promise.allSettled([
    batch('en', { contentId: 31, contentType: 'PLACE_REVIEW', field: 'CONTENT' }, signal),
    batch('en', { contentId: 4, contentType: 'PLACE', field: 'ADDRESS' }, signal),
  ]);
  expect(request).toHaveBeenCalledTimes(2);
  expect(review.status).toBe('rejected');
  expect(address).toMatchObject({ status: 'fulfilled', value: { text: 'Main Street' } });
});
