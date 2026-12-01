// 데이터 모델. core/ 폴더는 DOM·크롬 API를 쓰지 않는 순수 코드만 둔다.

export type SiteId = 'claude' | 'chatgpt' | 'gemini';

/** 미분류 그룹 ID. 새 질문이 들어가는 곳. 삭제·이름 변경은 안 되지만 열 순서는 자유. 위치(인덱스)가 아니라 이 ID로 찾는다. */
export const UNSORTED_ID = 'unsorted';

/** 미리보기 최대 길이 */
export const PREVIEW_MAX = 120;

export interface BlockMeta {
  /** 사이트가 준 안정 ID (Claude: data-turn-key, ChatGPT: data-chatgpt-search-message-ids) */
  id: string;
  /** 대화 내 순서. 소수라서 중간에 끼워 넣을 수 있다. 화면 번호는 정렬해서 계산 */
  order: number;
  /** 마지막으로 본 스크롤 콘텐츠 내 위치(px, 근사값) */
  approxPos?: number;
  preview: string;
  customTitle?: string;
  color?: string;
  pinned: boolean;
  /** 질문이 사라진 것으로 판단됨(수정·재생성 등) */
  missing?: boolean;
}

export interface Group {
  id: string;
  name: string;
  color?: string;
  /** 배열 순서 = 사용자가 정한 순서 */
  blockIds: string[];
}

export interface ConversationLayout {
  version: 1;
  site: SiteId;
  conversationId: string;
  /** 그룹 데이터. 순서는 항상 lanes를 왼→오, 위→아래로 펼친 순서와 같다(normalizeLanes가 맞춤) */
  groups: Group[];
  /** 그룹 배치의 원본. 바깥 = 레인(왼→오), 안쪽 = 그 레인의 그룹(위→아래). 미분류도 어느 레인에나 올 수 있다 */
  lanes: string[][];
  blocks: Record<string, BlockMeta>;
  lastFullScanAt?: number;
  updatedAt: number;
}

/** floating: 떠 있는 창, docked: 화면 위쪽 가로 띠 */
export type WindowMode = 'floating' | 'docked';

/** 화면(innerWidth/innerHeight) 대비 비율 0~1 */
export interface RatioRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WindowState {
  /** 2: 위치·크기를 화면 대비 비율로 저장 (1은 px, 로드할 때 한 번 변환) */
  version: 2;
  open: boolean;
  mode: WindowMode;
  rect: RatioRect;
  /** 도킹 띠 높이, innerHeight 대비 (떠 있는 창 크기와 따로 기억) */
  dockH: number;
  /** 접기: 헤더 + 그룹 칩만. 모드와 별개라 도킹 상태에서도 접을 수 있다 */
  collapsed: boolean;
}

export const DEFAULT_WINDOW: WindowState = {
  version: 2,
  open: true,
  mode: 'floating',
  // 오른쪽 위에 붙은 너비 32%, 높이 70%
  rect: { x: 0.665, y: 0.1, w: 0.32, h: 0.7 },
  dockH: 0.3,
  collapsed: false,
};

/** 지금 DOM에 렌더링된 질문 하나 (어댑터가 만들어 core에 넘김) */
export interface RenderedQuestion {
  id: string;
  text: string;
  /** 스크롤 콘텐츠 내 위치(px). 같은 스냅샷 안에서는 정확, 스냅샷 사이에선 근사 */
  pos: number;
  /**
   * 연속 구간 번호. 같은 번호끼리는 사이에 안 그려진 메시지가 없다(어댑터가 판단).
   * 없으면 전부 하나의 구간으로 본다(가상화 없는 사이트).
   */
  run?: number;
}

export function createLayout(site: SiteId, conversationId: string, now: number): ConversationLayout {
  return {
    version: 1,
    site,
    conversationId,
    groups: [{ id: UNSORTED_ID, name: '미분류', blockIds: [] }],
    lanes: [[UNSORTED_ID]],
    blocks: {},
    updatedAt: now,
  };
}

export function layoutKey(site: SiteId, conversationId: string): string {
  return `layout:${site}:${conversationId}`;
}

export function makePreview(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, PREVIEW_MAX);
}
