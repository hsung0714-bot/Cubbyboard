import type { ConversationLayout } from './model';

/**
 * 규칙 4: 이동 루프의 다음 행동을 정한다.
 * - found: 대상이 이미 렌더링돼 있음
 * - up / down: 렌더링된 구간보다 위/아래에 있음
 * - gone: 렌더링된 구간 안에 있어야 하는데 없음(사라진 질문)
 * - unknown: 판단할 기준이 없음(렌더링된 아는 블록이 없거나 대상이 모르는 블록)
 */
export type JumpPlan = 'found' | 'up' | 'down' | 'gone' | 'unknown';

export function planJump(layout: ConversationLayout, targetId: string, renderedIds: string[]): JumpPlan {
  if (renderedIds.includes(targetId)) return 'found';
  const target = layout.blocks[targetId];
  if (!target) return 'unknown';

  const orders = renderedIds
    .map((id) => layout.blocks[id]?.order)
    .filter((o): o is number => o !== undefined);
  if (orders.length === 0) return 'unknown';

  const min = Math.min(...orders);
  const max = Math.max(...orders);
  if (target.order < min) return 'up';
  if (target.order > max) return 'down';
  return 'gone';
}

/**
 * 탐색 한 걸음의 폭. 같은 방향으로 계속 가면(먼 질문) 두 배로, 방향이 뒤집히면(지나침) 반으로.
 * 가까운 질문은 첫 걸음(base)에서 찾으므로 지금처럼 한 칸씩 움직인다.
 */
export function nextStep(step: number, base: number, max: number, prev: 'up' | 'down' | null, dir: 'up' | 'down'): number {
  if (prev === null) return base;
  if (prev === dir) return Math.min(step * 2, Math.max(max, base));
  return Math.max(step / 2, base);
}
