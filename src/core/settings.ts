// 대화와 상관없는 전역 설정

export type Theme = 'auto' | 'light' | 'dark';
export const THEMES: Theme[] = ['auto', 'light', 'dark'];

export interface Settings {
  /** auto: 사이트 테마를 따라감 */
  theme: Theme;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'auto' };

/** 저장된 값이 없거나 이상하면 기본값 */
export function parseSettings(raw: unknown): Settings {
  const theme = (raw as Partial<Settings> | null | undefined)?.theme;
  return { theme: THEMES.includes(theme as Theme) ? (theme as Theme) : DEFAULT_SETTINGS.theme };
}

export const resolveTheme = (theme: Theme, pageDark: boolean): 'light' | 'dark' =>
  theme === 'auto' ? (pageDark ? 'dark' : 'light') : theme;
