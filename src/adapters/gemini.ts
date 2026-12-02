import type { SiteAdapter, RenderedQuestionEl } from './types';
import { allShown, contentPos, findScrollParent, firstShown, outermost, turnRuns } from './dom';
import { geminiConversationId, geminiQuestionText } from './gemini-parse';

// 2026-12-01 조사 기준 (Angular 앱: _ngcontent-*, ng-star-inserted 같은 자동 생성 속성·클래스는 쓰지 않는다)
// - 질문: user-query, 답변: model-response
// - 턴: 질문의 부모 div.conversation-container (질문+답변). id(16자리 hex)가 새로고침 전후 같음 → 블록 ID
//   #user-query-content-0 같은 순번 id는 수정·로딩에 따라 밀리므로 쓰지 않는다
// - 질문 텍스트: .query-text-line들, 화면 낭독기용 .cdk-visually-hidden("말씀하신 내용")은 제외
// - 첨부: user-query-file-preview [data-test-id="filename-label"]
// - 스크롤: infinite-scroller.chat-history (위로 가면 예전 턴을 더 불러옴), 가상화 전제
const QUESTION = 'user-query';
const TURN = '.conversation-container';
const LINE = '.query-text-line';
const HIDDEN = '.cdk-visually-hidden';
const FILE_NAME = 'user-query-file-preview [data-test-id="filename-label"]';
const SCROLLER = 'infinite-scroller.chat-history, [data-test-id="chat-history-container"]';

const texts = (els: Iterable<Element>) => [...els].map((el) => (el as HTMLElement).innerText ?? el.textContent ?? '');

function questionText(q: Element): string {
  const lines = q.querySelectorAll(LINE);
  // 줄 요소가 없으면 질문 전체에서 숨김 문구만 빼고 쓴다
  return geminiQuestionText({
    lines: lines.length ? texts(lines) : [q.querySelector('.query-text')?.textContent ?? ''],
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
    const turns = outermost(allShown<HTMLElement>(TURN));
    if (turns.length === 0) return [];
    const container = geminiAdapter.getScrollContainer();
    if (!container) return [];
    const runs = turnRuns(turns);
    const out: RenderedQuestionEl[] = [];
    for (const turn of turns) {
      const q = turn.querySelector<HTMLElement>(QUESTION);
      if (!q) continue;
      if (!turn.id) {
        if (import.meta.env.DEV && !warnedNoId) console.warn('[Cubby] Gemini 턴에 id가 없어 건너뜁니다', turn);
        warnedNoId = true;
        continue;
      }
      out.push({ id: turn.id, el: q, text: questionText(q), pos: contentPos(q, container), run: runs.get(turn) });
    }
    return out.sort((a, b) => a.pos - b.pos);
  },
};
