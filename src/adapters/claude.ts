import type { SiteAdapter, RenderedQuestionEl } from './types';
import { contentPos, findScrollParent, outermost, textOf, turnRuns } from './dom';

// 2026-12-01 조사 기준
// - 질문: [data-testid="user-message"]
// - 안정 ID: 조상의 data-turn-key (UUID)
// - 가상화: 화면 근처 메시지만 DOM에 있음
const QUESTION = '[data-testid="user-message"]';
const TURN_KEY = 'data-turn-key';

export const claudeAdapter: SiteAdapter = {
  site: 'claude',
  virtualized: true,

  matches: (url) => url.hostname === 'claude.ai',

  getConversationId: (url) => url.pathname.match(/^\/chat\/([\w-]+)/)?.[1] ?? null,

  getScrollContainer() {
    const first = document.querySelector(QUESTION);
    return first ? findScrollParent(first) : null;
  },

  getRenderedQuestions() {
    const nodes = [...document.querySelectorAll<HTMLElement>(QUESTION)];
    if (nodes.length === 0) return [];
    const container = findScrollParent(nodes[0]!);
    // 질문·답변 메시지 전체로 연속 구간을 판단 (항상 그려지는 마지막 턴 등을 분리하기 위해)
    const turns = outermost([...document.querySelectorAll(`[${TURN_KEY}]`)]);
    const runs = turnRuns(turns);
    const out: RenderedQuestionEl[] = [];
    for (const el of nodes) {
      const id = el.closest(`[${TURN_KEY}]`)?.getAttribute(TURN_KEY);
      if (!id) continue;
      const turn = turns.find((t) => t.contains(el));
      out.push({ id, el, text: textOf(el), pos: contentPos(el, container), run: turn ? runs.get(turn) : undefined });
    }
    return out.sort((a, b) => a.pos - b.pos);
  },
};
