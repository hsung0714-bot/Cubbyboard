import { planJump } from '../core/jump';
import type { ConversationLayout } from '../core/model';
import type { SiteAdapter } from '../adapters';
import { splitRuns } from '../core/merge';
import { viewportCenterPos } from '../adapters/dom';

const MAX_STEPS = 30;
const MAX_MS = 5000;
const STEP_RATIO = 0.8;
const SETTLE_MS = 160;

export type JumpResult = 'found' | 'gone' | 'timeout';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 규칙 4: 화면에 없는 질문까지 찾아가는 이동 루프.
 * 가상화 없는 사이트는 첫 단계에서 바로 찾는다.
 */
export async function jumpTo(
  adapter: SiteAdapter,
  getLayout: () => ConversationLayout | null,
  targetId: string,
  signal: { cancelled: boolean },
): Promise<JumpResult> {
  const started = Date.now();
  let usedApprox = false;

  for (let step = 0; step < MAX_STEPS && Date.now() - started < MAX_MS; step++) {
    if (signal.cancelled) return 'timeout';
    const layout = getLayout();
    if (!layout) return 'timeout';

    const rendered = adapter.getRenderedQuestions();
    const hit = rendered.find((q) => q.id === targetId);
    if (hit) {
      hit.el.scrollIntoView({ block: 'center', behavior: step === 0 ? 'smooth' : 'auto' });
      highlight(hit.el);
      return 'found';
    }

    const container = adapter.getScrollContainer();
    if (!container) return 'timeout';
    // 화면 근처의 연속 구간만 기준으로 삼는다(항상 그려져 있는 마지막 턴 등은 제외)
    const runs = splitRuns(rendered);
    const center = viewportCenterPos(container);
    const mainRun = nearestRun(runs, center);
    const plan = planJump(layout, targetId, mainRun.map((q) => q.id));
    if (plan === 'gone') return 'gone';

    const approx = layout.blocks[targetId]?.approxPos;
    if (!usedApprox && approx !== undefined) {
      // 1차: 마지막으로 본 대략 위치로 점프
      usedApprox = true;
      container.scrollTop = Math.max(0, approx - container.clientHeight / 2);
    } else if (plan === 'up' || plan === 'down') {
      const delta = container.clientHeight * STEP_RATIO;
      container.scrollTop += plan === 'up' ? -delta : delta;
    } else {
      // 판단 기준이 없으면 위쪽부터 훑는다
      container.scrollTop -= container.clientHeight * STEP_RATIO;
    }
    await sleep(SETTLE_MS);
  }
  return 'timeout';
}

function nearestRun<T extends { pos: number }>(runs: T[][], center: number): T[] {
  let best: T[] = [];
  let bestDist = Infinity;
  for (const run of runs) {
    const first = run[0]!.pos;
    const last = run[run.length - 1]!.pos;
    const dist = center < first ? first - center : center > last ? center - last : 0;
    if (dist < bestDist) [best, bestDist] = [run, dist];
  }
  return best;
}

const HIGHLIGHT_MS = 1600;

function highlight(el: HTMLElement) {
  const prev = { outline: el.style.outline, offset: el.style.outlineOffset, transition: el.style.transition };
  el.style.transition = 'outline-color 0.4s ease';
  el.style.outline = '2px solid #378ADD';
  el.style.outlineOffset = '4px';
  setTimeout(() => {
    el.style.outline = prev.outline;
    el.style.outlineOffset = prev.offset;
    el.style.transition = prev.transition;
  }, HIGHLIGHT_MS);
}
