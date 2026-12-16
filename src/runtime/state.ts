import { createStore } from 'zustand/vanilla';
import { DEFAULT_SETTINGS, type Theme } from '../core/settings';
import { DEFAULT_WINDOW, type ConversationLayout, type SiteId, type WindowState } from '../core/model';

export type BoardStatus =
  | 'unsupported' // 지원하지 않는 사이트
  | 'no-conversation' // 새 대화 화면 등 대화 ID가 없음
  | 'waiting' // 질문 요소를 기다리는 중
  | 'needs-scan' // 저장된 보드가 없음 → 사용자가 '전체 불러오기'를 눌러야 모은다
  | 'ready'
  | 'not-found'; // 기다려도 질문을 못 찾음 → 구조 변경 의심

export interface AppState {
  site: SiteId | null;
  status: BoardStatus;
  layout: ConversationLayout | null;
  /** 지금 DOM에 렌더링된 블록 ID */
  renderedIds: string[];
  window: WindowState;
  /** 사이트가 다크 모드인지 (theme이 auto일 때 씀) */
  dark: boolean;
  theme: Theme;
  jumpingId: string | null;
  /** 스크롤 스파이: 채팅 화면 중앙에 가장 가까운 질문 */
  spyId: string | null;
  toast: string | null;
  /** 전체 불러오기 진행률(0~1). 스캔 중이 아니면 null */
  scanProgress: number | null;
}

export const appStore = createStore<AppState>(() => ({
  site: null,
  status: 'waiting',
  layout: null,
  renderedIds: [],
  window: DEFAULT_WINDOW,
  dark: false,
  theme: DEFAULT_SETTINGS.theme,
  jumpingId: null,
  spyId: null,
  toast: null,
  scanProgress: null,
}));

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function showToast(message: string, ms = 2400) {
  clearTimeout(toastTimer);
  appStore.setState({ toast: message });
  toastTimer = setTimeout(() => appStore.setState({ toast: null }), ms);
}
