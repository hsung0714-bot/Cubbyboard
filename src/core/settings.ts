// 대화와 상관없는 전역 설정

export type Theme = 'auto' | 'light' | 'dark';
export const THEMES: Theme[] = ['auto', 'light', 'dark'];

export type Language = 'auto' | 'ko' | 'en';
export const LANGUAGES: Language[] = ['auto', 'ko', 'en'];

export interface Settings {
  /** auto: 사이트 테마를 따라감 */
  theme: Theme;
  /** auto: 브라우저 언어를 따라감 */
  language: Language;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'auto', language: 'auto' };

/** 저장된 값이 없거나 이상하면 기본값 */
export function parseSettings(raw: unknown): Settings {
  const { theme, language } = (raw ?? {}) as Partial<Settings>;
  return {
    theme: THEMES.includes(theme as Theme) ? (theme as Theme) : DEFAULT_SETTINGS.theme,
    language: LANGUAGES.includes(language as Language) ? (language as Language) : DEFAULT_SETTINGS.language,
  };
}

export const resolveTheme = (theme: Theme, pageDark: boolean): 'light' | 'dark' =>
  theme === 'auto' ? (pageDark ? 'dark' : 'light') : theme;
