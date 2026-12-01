import type { ConversationLayout } from './model';

// 그룹 배치(레인). 레인 = 세로 줄, 그 안에 그룹이 위→아래로 쌓인다.
// 불변 조건: 모든 그룹이 정확히 한 레인에 한 번, 빈 레인 없음, groups 순서 = lanes 펼친 순서.

export type Lanes = string[][];

/** 놓을 자리: 다른 그룹 위/아래에 쌓기, 또는 laneIndex 자리에 새 레인 (옮기기 전 레인 기준) */
export type GroupTarget = { stack: string; after: boolean } | { newLane: number };

export function findGroup(lanes: Lanes, groupId: string): { lane: number; index: number } | null {
  for (let lane = 0; lane < lanes.length; lane++) {
    const index = lanes[lane]!.indexOf(groupId);
    if (index >= 0) return { lane, index };
  }
  return null;
}

const sameLanes = (a: unknown, b: Lanes) =>
  Array.isArray(a) &&
  a.length === b.length &&
  b.every((lane, i) => Array.isArray(a[i]) && a[i].length === lane.length && lane.every((id, j) => a[i][j] === id));

/**
 * 저장 데이터 마이그레이션·복구. lanes가 없으면 그룹 하나 = 레인 하나(예전 모습 그대로).
 * 없는 그룹 ID·중복은 지우고, 빈 레인은 없애고, lanes에 빠진 그룹은 맨 뒤에 새 레인으로 붙인다.
 * 고칠 게 없으면 같은 객체를 돌려준다.
 */
export function normalizeLanes(layout: ConversationLayout): ConversationLayout {
  const byId = new Map(layout.groups.map((g) => [g.id, g]));
  const seen = new Set<string>();
  const keep = (id: unknown): id is string => {
    if (typeof id !== 'string' || !byId.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  };
  const raw: unknown[] = Array.isArray(layout.lanes) ? layout.lanes : layout.groups.map((g) => [g.id]);
  const lanes = raw.map((lane) => (Array.isArray(lane) ? lane.filter(keep) : [])).filter((lane) => lane.length);
  for (const g of layout.groups) if (keep(g.id)) lanes.push([g.id]);

  const flat = lanes.flat();
  if (sameLanes(layout.lanes, lanes) && layout.groups.every((g, i) => g.id === flat[i])) return layout;
  return { ...layout, lanes, groups: flat.map((id) => byId.get(id)!) };
}

/** 그룹을 target 자리로. 변화가 없거나 불가능하면 같은 객체 */
export function placeGroup(layout: ConversationLayout, groupId: string, target: GroupTarget, now = Date.now()): ConversationLayout {
  if (!findGroup(layout.lanes, groupId)) return layout;
  // 빠진 자리는 빈 레인으로 남겨 두어 target의 레인 번호가 그대로 맞게 하고, 마지막에 정리한다
  const lanes = layout.lanes.map((lane) => lane.filter((id) => id !== groupId));
  if ('newLane' in target) {
    lanes.splice(Math.min(Math.max(target.newLane, 0), lanes.length), 0, [groupId]);
  } else {
    const at = target.stack === groupId ? null : findGroup(lanes, target.stack);
    if (!at) return layout;
    lanes[at.lane]!.splice(at.index + (target.after ? 1 : 0), 0, groupId);
  }
  const next = normalizeLanes({ ...layout, lanes });
  return sameLanes(layout.lanes, next.lanes) ? layout : { ...next, updatedAt: now };
}

export type GroupMove = 'up' | 'down' | 'left' | 'right' | 'split';

/** 그룹 메뉴에서 할 수 있는 이동. 불가능한 항목은 빠진다 */
export function groupMoves(lanes: Lanes, groupId: string): Partial<Record<GroupMove, GroupTarget>> {
  const p = findGroup(lanes, groupId);
  if (!p) return {};
  const lane = lanes[p.lane]!;
  const left = lanes[p.lane - 1];
  const right = lanes[p.lane + 1];
  const moves: Partial<Record<GroupMove, GroupTarget>> = {};
  if (p.index > 0) moves.up = { stack: lane[p.index - 1]!, after: false };
  if (p.index < lane.length - 1) moves.down = { stack: lane[p.index + 1]!, after: true };
  if (left) moves.left = { stack: left[left.length - 1]!, after: true };
  if (right) moves.right = { stack: right[right.length - 1]!, after: true };
  if (lane.length > 1) moves.split = { newLane: p.lane + 1 };
  return moves;
}
