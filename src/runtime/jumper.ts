import { nextStep, planJump } from '../core/jump';
import type { ConversationLayout } from '../core/model';
import type { SiteAdapter } from '../adapters';
import { splitRuns } from '../core/merge';
import { viewportCenterPos } from '../adapters/dom';

// 긴 대화(위쪽 예전 턴을 네트워크로 불러오는 Gemini 등)도 기다릴 수 있게. 사용자가 스크롤하면 바로 취소된다
const MAX_STEPS = 150;
const MAX_MS = 20_000;
const STEP_RATIO = 0.8;
const SETTLE_MS = 160;
/** 목적지가 화면 높이의 이 배수 안이면 부드럽게, 더 멀면 바로 이동 */
const SMOOTH_WITHIN = 1.5;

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
  let stride = 0;
  let lastDir: 'up' | 'down' | null = null;

  for (let step = 0; step < MAX_STEPS && Date.now() - started < MAX_MS; step++) {
    if (signal.cancelled) return 'timeout';
    const layout = getLayout();
    if (!layout) return 'timeout';

    const rendered = adapter.getRenderedQuestions();
    const hit = rendered.find((q) => q.id === targetId);
    if (hit) {
      const r = hit.el.getBoundingClientRect();
      const far = Math.abs((r.top + r.bottom) / 2 - window.innerHeight / 2) > window.innerHeight * SMOOTH_WITHIN;
      // 'instant': 사이트 CSS의 scroll-behavior: smooth를 무시하고 바로 이동
      hit.el.scrollIntoView({ block: 'center', behavior: far ? 'instant' : 'smooth' });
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
      jumpScroll(container, Math.max(0, approx - container.clientHeight / 2));
    } else if (plan === 'up' || plan === 'down') {
      stride = nextStep(stride, container.clientHeight * STEP_RATIO, container.scrollHeight, lastDir, plan);
      lastDir = plan;
      jumpScroll(container, container.scrollTop + (plan === 'up' ? -stride : stride));
    } else {
      // 판단 기준이 없으면 위쪽부터 훑는다
      jumpScroll(container, container.scrollTop - container.clientHeight * STEP_RATIO);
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

/** 탐색 루프 중간 단계는 항상 바로 이동 (부드러운 스크롤로 지나가는 질문이 스파이에 잡히지 않게) */
function jumpScroll(container: HTMLElement, top: number) {
  container.scrollTo({ top, behavior: 'instant' });
}

const HIGHLIGHT_MS = 1600;
/** 지금 테두리가 켜진 질문. 새 이동이 오면 이전 것을 바로 끈다(목적지에만 표시) */
let clearHighlight: (() => void) | null = null;

function highlight(el: HTMLElement) {
  clearHighlight?.();
  const prev = { outline: el.style.outline, offset: el.style.outlineOffset, transition: el.style.transition };
  el.style.transition = 'outline-color 0.4s ease';
  el.style.outline = '2px solid #378ADD';
  el.style.outlineOffset = '4px';
  const restore = () => {
    clearTimeout(timer);
    el.style.outline = prev.outline;
    el.style.outlineOffset = prev.offset;
    el.style.transition = prev.transition;
    if (clearHighlight === restore) clearHighlight = null;
  };
  const timer = setTimeout(restore, HIGHLIGHT_MS);
  clearHighlight = restore;
}

/** 스크롤이 멈출 때까지 기다린다(연속 몇 프레임 위치가 같으면 멈춘 것으로 본다) */
export async function scrollSettled(container: HTMLElement | null, maxMs = 1500): Promise<void> {
  if (!container) return;
  const until = Date.now() + maxMs;
  let last = container.scrollTop;
  let still = 0;
  while (still < 3 && Date.now() < until) {
    await new Promise((r) => requestAnimationFrame(r));
    still = container.scrollTop === last ? still + 1 : 0;
    last = container.scrollTop;
  }
}
