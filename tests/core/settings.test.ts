import { describe, expect, it } from 'vitest';
import { parseSettings, resolveTheme } from '../../src/core/settings';

describe('parseSettings', () => {
  it('저장된 테마를 읽고, 없거나 이상하면 auto', () => {
    expect(parseSettings({ theme: 'light' })).toEqual({ theme: 'light', language: 'auto' });
    expect(parseSettings({ theme: 'dark' })).toEqual({ theme: 'dark', language: 'auto' });
    expect(parseSettings(undefined)).toEqual({ theme: 'auto', language: 'auto' });
    expect(parseSettings(null)).toEqual({ theme: 'auto', language: 'auto' });
    expect(parseSettings({ theme: 'pink' })).toEqual({ theme: 'auto', language: 'auto' });
  });

  it('저장된 언어를 읽고, 없거나 이상하면 auto', () => {
    expect(parseSettings({ theme: 'dark', language: 'en' })).toEqual({ theme: 'dark', language: 'en' });
    expect(parseSettings({ language: 'xx' }).language).toBe('auto');
  });
});

describe('resolveTheme', () => {
  it('auto는 사이트를 따르고, light·dark는 사이트와 상관없이 고정', () => {
    expect(resolveTheme('auto', true)).toBe('dark');
    expect(resolveTheme('auto', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
