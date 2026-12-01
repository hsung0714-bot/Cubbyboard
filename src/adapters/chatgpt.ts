import type { SiteAdapter, RenderedQuestionEl } from './types';
import { allShown, contentPos, findScrollParent, firstShown, outermost, textOf, turnRuns } from './dom';

// 2026-12-01 조사 기준 (예전 data-message-author-role / data-message-id 는 사라짐)
// - 질문 단위: [data-chatgpt-search-unit-key$=":user"]
// - 안정 ID: 같은 요소의 data-chatgpt-search-message-ids (UUID, 첫 값 사용)
// - 대체: [data-conversation-role="user"]
// - 긴 대화에서는 가상화됨(턴 껍데기 [data-virtualized-turn], 화면 근처만 그려짐)
// - 스크롤 컨테이너: div.thread-scroll-container (window 아님)
// - ★ 전에 연 대화 화면을 숨긴 채(크기 0) DOM에 남겨둔다. 스레드 컨테이너가 여러 개 있고
//   보이는 건 하나뿐 → 반드시 "보이는 스레드" 안에서만 찾는다. 문서 전체에서 찾으면
//   다른 대화의 질문이 위치 0으로 섞여 들어와 순서·이동이 전부 틀어진다.
const PRIMARY = '[data-chatgpt-search-unit-key$=":user"]';
/** 질문·답변 단위 요소. 연속 구간(run) 판단에 쓴다 */
const UNIT = '[data-chatgpt-search-unit-key]';
const SCROLLER = '.thread-scroll-container, [data-app-action-timeline-scroll]';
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

/** 지금 보고 있는 대화의 스레드(스크롤 컨테이너). 숨겨진 예전 대화 화면은 건너뛴다 */
function activeThread(): HTMLElement | null {
  return firstShown<HTMLElement>(SCROLLER);
}

function questionNodes(root: ParentNode): HTMLElement[] {
  const primary = allShown<HTMLElement>(PRIMARY, root);
  return primary.length ? primary : allShown<HTMLElement>(FALLBACK, root);
}

export const chatgptAdapter: SiteAdapter = {
  site: 'chatgpt',
  virtualized: true,

  matches: (url) => url.hostname === 'chatgpt.com',

  // /c/<id> 와 GPTs의 /g/<gpt>/c/<id> 둘 다
  getConversationId: (url) => url.pathname.match(/\/c\/([\w-]+)/)?.[1] ?? null,

  getScrollContainer() {
    const thread = activeThread();
    if (thread) return thread;
    // 스레드 셀렉터가 바뀐 경우: 보이는 질문에서 스크롤 부모를 찾는다
    const first = questionNodes(document)[0];
    return first ? findScrollParent(first) : null;
  },

  getRenderedQuestions() {
    const thread = activeThread();
    const root: ParentNode = thread ?? document;
    const nodes = questionNodes(root);
    if (nodes.length === 0) return [];
    const container = thread ?? findScrollParent(nodes[0]!);
    // Claude와 같은 방식: 질문·답변 단위 요소 사이의 빈틈으로 연속 구간을 나눈다
    const units = outermost(allShown(UNIT, root));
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
