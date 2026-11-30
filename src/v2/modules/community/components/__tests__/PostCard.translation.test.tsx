import { mockTranslationApi } from '../../../../app/testing/mockTranslationApi';
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../../app/testing/testProviders';
import PostCard from '../PostCard';

afterEach(() => jest.restoreAllMocks());

test('외국어 제목과 미리보기를 한국어로 번역하고 원문으로 돌아가며 글을 열지 않는다', async () => {
  const translate = mockTranslationApi(item => item.field === 'TITLE' ? '대구 여행' : '즐거운 여행이었습니다.');
  const onPress = jest.fn();
  const { user } = await renderWithProviders(<PostCard now={new Date()} onOpenOverflow={jest.fn()} onPress={onPress}
    post={{ postId: 901, title: '大邱旅行', contentPreview: '这是一次愉快的旅行。' }} />, { language: 'ko' });
  expect(screen.queryByRole('button', { name: '번역하기' })).toBeNull();
  expect(await screen.findByText('대구 여행')).toBeVisible();
  expect(screen.getByText('즐거운 여행이었습니다.')).toBeVisible();
  expect(translate).toHaveBeenCalledWith('/translations', { targetLanguage: 'ko', items: [
    { contentId: 901, contentType: 'POST', field: 'TITLE' }, { contentId: 901, contentType: 'POST', field: 'CONTENT' },
  ] }, expect.anything());
  expect(screen.getByText('번역 · Qwen')).toBeVisible();
  await user.longPress(screen.getByRole('button', { name: '대구 여행' }));
  await user.press(screen.getByRole('button', { name: '원문 보기' }));
  expect(screen.getByText('大邱旅行')).toBeVisible();
  expect(screen.getByText('这是一次愉快的旅行。')).toBeVisible();
  expect(onPress).not.toHaveBeenCalled();
});
