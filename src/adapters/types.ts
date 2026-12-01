import type { RenderedQuestion, SiteId } from '../core/model';

/** 렌더링된 질문 + 실제 DOM 요소 (core에는 요소 없이 RenderedQuestion만 넘긴다) */
export interface RenderedQuestionEl extends RenderedQuestion {
  el: HTMLElement;
}

/**
 * 사이트별 DOM 지식은 전부 여기에만 둔다.
 * 사이트 구조가 바뀌면 해당 어댑터 파일만 고치면 된다.
 */
export interface SiteAdapter {
  site: SiteId;
  /** 화면 근처 메시지만 DOM에 남기는 사이트인지 (Claude·ChatGPT 모두 true). 정보용이며 로직을 이 값으로 가르지 않는다 */
  virtualized: boolean;
  matches(url: URL): boolean;
  getConversationId(url: URL): string | null;
  /** 채팅이 실제로 스크롤되는 요소. 문서 전체가 스크롤되면 document.scrollingElement */
  getScrollContainer(): HTMLElement | null;
  /** 지금 DOM에 있는 질문만, 위→아래 순서로 */
  getRenderedQuestions(): RenderedQuestionEl[];
}
