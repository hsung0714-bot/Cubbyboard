import type { SiteAdapter, RenderedQuestionEl } from './types';
import { allShown, contentPos, findScrollParent, firstShown, outermost, turnRuns } from './dom';
import { geminiConversationId, geminiQuestionText } from './gemini-parse';

// 2026-12-16 조사 기준: React(StyleX 자동 클래스 x9f619 등)로 새로 바뀜. 자동 클래스는 쓰지 않는다
// - 질문: section[data-test-id="user-query"], 텍스트: [data-testid="user-prompt-content"]
// - 턴: 질문을 감싼 div의 id(16자리 hex) → 블록 ID. 예전 구조(.conversation-container의 id)와 같은 값이라 저장된 보드가 이어진다
// - 스크롤: [data-chat-scrollport]
// 예전 구조(2026-12-01, Angular)도 같이 지원: user-query / .query-text-line / infinite-scroller.chat-history
const QUESTION = 'user-query, [data-test-id="user-query"]';
const TURN_ID = /^[0-9a-f]{8,}$/i;
const LINE = '.query-text-line';
const PROMPT = '[data-testid="user-prompt-content"], .query-text';
const HIDDEN = '.cdk-visually-hidden';
const FILE_NAME = 'user-query-file-preview [data-test-id="filename-label"]';
const SCROLLER = '[data-chat-scrollport], infinite-scroller.chat-history, [data-test-id="chat-history-container"]';

/** 질문을 감싼 턴(질문+답변): id가 hex인 가장 가까운 조상 */
function turnOf(q: Element): HTMLElement | null {
  for (let p = q.parentElement; p; p = p.parentElement) if (TURN_ID.test(p.id)) return p;
  return null;
}

// 화면 밖(content-visibility: auto) 요소는 innerText가 비어 있을 수 있어 textContent로 대신한다
const texts = (els: Iterable<Element>) => [...els].map((el) => (el as HTMLElement).innerText || el.textContent || '');

function questionText(q: Element): string {
  const lines = q.querySelectorAll(LINE);
  // 줄 요소가 없으면 질문 전체에서 숨김 문구만 빼고 쓴다
  return geminiQuestionText({
    lines: texts(lines.length ? lines : q.querySelectorAll(PROMPT)),
    hidden: texts(q.querySelectorAll(lines.length ? `${LINE} ${HIDDEN}` : HIDDEN)),
    files: texts(q.querySelectorAll(FILE_NAME)),
  });
}

let warnedNoId = false;

export const geminiAdapter: SiteAdapter = {
  site: 'gemini',
  virtualized: true,

  matches: (url) => url.hostname === 'gemini.google.com',

  getConversationId: (url) => geminiConversationId(url.pathname),

  getScrollContainer() {
    // 숨겨진 화면에 남은 컨테이너는 건너뛴다
    const scrollers = allShown<HTMLElement>(SCROLLER);
    const scroller = scrollers.find((s) => s.scrollHeight > s.clientHeight) ?? scrollers[0] ?? null;
    if (scroller && scroller.scrollHeight > scroller.clientHeight) return scroller;
    const first = firstShown(QUESTION);
    return first ? findScrollParent(first) : scroller;
  },

  getRenderedQuestions() {
    const qs = allShown<HTMLElement>(QUESTION);
    if (qs.length === 0) return [];
    const container = geminiAdapter.getScrollContainer();
    if (!container) return [];
    const turnByQ = new Map(qs.map((q) => [q, turnOf(q)] as const));
    const runs = turnRuns(outermost([...new Set(turnByQ.values())].filter((t): t is HTMLElement => !!t)));
    const out: RenderedQuestionEl[] = [];
    for (const [q, turn] of turnByQ) {
      if (!turn) {
        if (import.meta.env.DEV && !warnedNoId) console.warn('[Cubby] Gemini 턴에 id가 없어 건너뜁니다', q);
        warnedNoId = true;
        continue;
      }
      out.push({ id: turn.id, el: q, text: questionText(q), pos: contentPos(q, container), run: runs.get(turn) });
    }
    return out.sort((a, b) => a.pos - b.pos);
  },
};
