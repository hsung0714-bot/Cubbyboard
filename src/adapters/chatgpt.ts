import type { SiteAdapter, RenderedQuestionEl } from './types';
import { contentPos, findScrollParent, outermost, textOf, turnRuns } from './dom';

// 2026-12-01 조사 기준 (예전 data-message-author-role / data-message-id 는 사라짐)
// - 질문 단위: [data-chatgpt-search-unit-key$=":user"]
// - 안정 ID: 같은 요소의 data-chatgpt-search-message-ids (UUID, 첫 값 사용)
// - 대체: [data-conversation-role="user"]
// - 긴 대화에서는 가상화됨(화면 근처만 DOM에 남음, 짧은 대화는 전부 렌더링)
// - 스크롤 컨테이너: div.thread-scroll-container (window 아님)
const PRIMARY = '[data-chatgpt-search-unit-key$=":user"]';
/** 질문·답변 단위 요소. 연속 구간(run) 판단에 쓴다 */
const UNIT = '[data-chatgpt-search-unit-key]';
const SCROLLER = '.thread-scroll-container';
const FALLBACK = '[data-conversation-role="user"]';
const ID_ATTR = 'data-chatgpt-search-message-ids';
const BUBBLE = '[data-user-message-bubble="true"]';

function firstId(value: string | null | undefined): string | null {
  const id = value?.split(/[\s,]+/).find(Boolean);
  return id ?? null;
}

function idFor(el: HTMLElement): string | null {
  return (
    firstId(el.getAttribute(ID_ATTR)) ??
    firstId(el.closest(`[${ID_ATTR}]`)?.getAttribute(ID_ATTR)) ??
    firstId(el.querySelector(`[${ID_ATTR}]`)?.getAttribute(ID_ATTR))
  );
}

function questionNodes(): HTMLElement[] {
  const primary = [...document.querySelectorAll<HTMLElement>(PRIMARY)];
  return primary.length ? primary : [...document.querySelectorAll<HTMLElement>(FALLBACK)];
}

export const chatgptAdapter: SiteAdapter = {
  site: 'chatgpt',
  virtualized: true,

  matches: (url) => url.hostname === 'chatgpt.com' || url.hostname === 'chat.openai.com',

  // /c/<id> 와 GPTs의 /g/<gpt>/c/<id> 둘 다
  getConversationId: (url) => url.pathname.match(/\/c\/([\w-]+)/)?.[1] ?? null,

  getScrollContainer() {
    const scroller = document.querySelector<HTMLElement>(SCROLLER);
    if (scroller) return scroller;
    const first = questionNodes()[0];
    return first ? findScrollParent(first) : null;
  },

  getRenderedQuestions() {
    const nodes = questionNodes();
    if (nodes.length === 0) return [];
    const container = chatgptAdapter.getScrollContainer()!;
    // Claude와 같은 방식: 질문·답변 단위 요소 사이의 빈틈으로 연속 구간을 나눈다
    const units = outermost([...document.querySelectorAll(UNIT)]);
    const runs = turnRuns(units);
    const out: RenderedQuestionEl[] = [];
    for (const el of nodes) {
      const id = idFor(el);
      if (!id) continue;
      const text = textOf(el.querySelector(BUBBLE) ?? el);
      const unit = units.find((u) => u.contains(el));
      out.push({ id, el, text, pos: contentPos(el, container), run: unit ? runs.get(unit) : undefined });
    }
    return out.sort((a, b) => a.pos - b.pos);
  },
};
