import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ browser: {} as { storage?: { local: { set: ReturnType<typeof vi.fn> } } } }));
vi.mock('wxt/browser', () => fake);

import { flushSaves, saveSettings } from '../../src/runtime/storage';
import { appStore } from '../../src/runtime/state';

beforeEach(() => {
  vi.useFakeTimers();
  appStore.setState({ toast: null, language: 'ko' });
});
afterEach(() => vi.useRealTimers());

it('확장이 새로고침돼 storage가 사라진 탭에서는 오류 대신 새로고침을 안내한다', () => {
  fake.browser.storage = undefined;
  saveSettings({ theme: 'dark', language: 'ko' });
  expect(() => vi.advanceTimersByTime(500)).not.toThrow();
  expect(appStore.getState().toast).toContain('새로고침');
  saveSettings({ theme: 'dark', language: 'ko' });
  expect(() => flushSaves()).not.toThrow();
});

it('평소에는 그대로 저장한다', () => {
  const set = vi.fn();
  fake.browser.storage = { local: { set } };
  saveSettings({ theme: 'dark', language: 'ko' });
  vi.advanceTimersByTime(500);
  expect(set).toHaveBeenCalledWith({ settings: { theme: 'dark', language: 'ko' } });
  expect(appStore.getState().toast).toBeNull();
});
