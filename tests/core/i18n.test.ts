import { describe, expect, it } from 'vitest';
import { groupLabel, messagesFor } from '../../src/core/i18n';
import { UNSORTED_ID } from '../../src/core/model';

describe('messagesFor', () => {
  it('auto는 브라우저가 한국어일 때만 한국어, 나머지는 영어', () => {
    expect(messagesFor('auto', 'ko-KR').lang).toBe('ko');
    expect(messagesFor('auto', 'ko').lang).toBe('ko');
    expect(messagesFor('auto', 'ja').lang).toBe('en');
    expect(messagesFor('auto', 'kok-IN').lang).toBe('en');
  });

  it('직접 고른 언어는 브라우저 언어보다 우선', () => {
    expect(messagesFor('en', 'ko-KR').lang).toBe('en');
    expect(messagesFor('ko', 'en-US').lang).toBe('ko');
  });

  it('영어 문구에 한글이 남아 있지 않다', () => {
    const texts = (v: unknown): string[] =>
      typeof v === 'function' ? [String(v(1, 1))] : typeof v === 'object' ? Object.values(v!).flatMap(texts) : [String(v)];
    expect(texts(messagesFor('en', '')).filter((s) => /[가-힣]/.test(s))).toEqual([]);
  });
});

it('미분류만 지금 언어로 보여주고 사용자가 지은 이름은 그대로 둔다', () => {
  const en = messagesFor('en', '');
  expect(groupLabel({ id: UNSORTED_ID, name: '미분류', blockIds: [] }, en)).toBe('Unsorted');
  expect(groupLabel({ id: 'g-1', name: '설계', blockIds: [] }, en)).toBe('설계');
});
