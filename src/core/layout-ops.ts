import { UNSORTED_ID, type BlockMeta, type ConversationLayout, type Group } from './model';
import { normalizeLanes } from './lanes';

// 사용자가 배치를 바꾸는 순수 함수들. 바뀌면 updatedAt을 갱신한 새 객체, 변화가 없으면 같은 객체를 반환한다.

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/** 새 그룹은 맨 오른쪽 새 레인으로, 지운 그룹은 레인에서 빠진다(normalizeLanes) */
function withGroups(layout: ConversationLayout, groups: Group[], now: number): ConversationLayout {
  return normalizeLanes({ ...layout, groups, updatedAt: now });
}

export function createGroup(layout: ConversationLayout, name: string, id: string, now = Date.now()): ConversationLayout {
  if (layout.groups.some((g) => g.id === id)) return layout;
  return withGroups(layout, [...layout.groups, { id, name, blockIds: [] }], now);
}

export function renameGroup(layout: ConversationLayout, groupId: string, name: string, now = Date.now()): ConversationLayout {
  const trimmed = name.trim();
  const group = layout.groups.find((g) => g.id === groupId);
  if (!group || groupId === UNSORTED_ID || !trimmed || group.name === trimmed) return layout;
  return withGroups(layout, layout.groups.map((g) => (g.id === groupId ? { ...g, name: trimmed } : g)), now);
}

/** 안의 블록은 미분류 맨 끝으로. 미분류는 삭제할 수 없다 */
export function deleteGroup(layout: ConversationLayout, groupId: string, now = Date.now()): ConversationLayout {
  const group = layout.groups.find((g) => g.id === groupId);
  if (!group || groupId === UNSORTED_ID) return layout;
  const groups = layout.groups
    .filter((g) => g.id !== groupId)
    .map((g) => (g.id === UNSORTED_ID ? { ...g, blockIds: [...g.blockIds, ...group.blockIds] } : g));
  return withGroups(layout, groups, now);
}

/** 열 안 이동과 열 사이 이동 모두. toIndex는 "옮긴 뒤" 대상 열에서의 위치이며 범위 밖이면 양끝으로 맞춘다 */
export function moveBlock(
  layout: ConversationLayout,
  blockId: string,
  toGroupId: string,
  toIndex: number,
  now = Date.now(),
): ConversationLayout {
  const from = layout.groups.find((g) => g.blockIds.includes(blockId));
  const to = layout.groups.find((g) => g.id === toGroupId);
  if (!from || !to) return layout;

  const target = to.blockIds.filter((id) => id !== blockId);
  const index = clamp(toIndex, 0, target.length);
  if (from === to && from.blockIds.indexOf(blockId) === index) return layout;
  target.splice(index, 0, blockId);

  const groups = layout.groups.map((g) => {
    if (g === to) return { ...g, blockIds: target };
    if (g === from) return { ...g, blockIds: g.blockIds.filter((id) => id !== blockId) };
    return g;
  });
  return withGroups(layout, groups, now);
}

/** color가 없으면 색을 지운다. 미분류도 색을 정할 수 있다 */
export function setGroupColor(layout: ConversationLayout, groupId: string, color: string | undefined, now = Date.now()): ConversationLayout {
  const group = layout.groups.find((g) => g.id === groupId);
  if (!group || group.color === color) return layout;
  const { color: _, ...rest } = group;
  const next = color ? { ...rest, color } : rest;
  return withGroups(layout, layout.groups.map((g) => (g === group ? next : g)), now);
}

/** 사용자가 요청했을 때만: 열 안 블록을 대화 순서(order 오름차순)로 */
export function sortGroupByConversation(layout: ConversationLayout, groupId: string, now = Date.now()): ConversationLayout {
  const group = layout.groups.find((g) => g.id === groupId);
  if (!group) return layout;
  const orderOf = (id: string) => layout.blocks[id]?.order ?? Infinity;
  const sorted = [...group.blockIds].sort((a, b) => orderOf(a) - orderOf(b));
  if (sorted.every((id, i) => id === group.blockIds[i])) return layout;
  return withGroups(layout, layout.groups.map((g) => (g === group ? { ...g, blockIds: sorted } : g)), now);
}

// ---------- 블록 꾸미기 (그룹 안 순서는 건드리지 않는다) ----------

function patchBlock(
  layout: ConversationLayout,
  blockId: string,
  patch: (b: BlockMeta) => BlockMeta,
  now: number,
): ConversationLayout {
  const block = layout.blocks[blockId];
  if (!block) return layout;
  const next = patch(block);
  if (next === block) return layout;
  return { ...layout, blocks: { ...layout.blocks, [blockId]: next }, updatedAt: now };
}

/** 빈 값이면 customTitle을 지워 원래 미리보기로 되돌린다 */
export function renameBlock(layout: ConversationLayout, blockId: string, title: string, now = Date.now()): ConversationLayout {
  const trimmed = title.trim();
  return patchBlock(
    layout,
    blockId,
    (b) => {
      if ((b.customTitle ?? '') === trimmed) return b;
      const { customTitle: _, ...rest } = b;
      return trimmed ? { ...rest, customTitle: trimmed } : rest;
    },
    now,
  );
}

/** color가 없으면 색을 지운다 */
export function setBlockColor(layout: ConversationLayout, blockId: string, color: string | undefined, now = Date.now()): ConversationLayout {
  return patchBlock(
    layout,
    blockId,
    (b) => {
      if (b.color === color) return b;
      const { color: _, ...rest } = b;
      return color ? { ...rest, color } : rest;
    },
    now,
  );
}

export function togglePin(layout: ConversationLayout, blockId: string, now = Date.now()): ConversationLayout {
  return patchBlock(layout, blockId, (b) => ({ ...b, pinned: !b.pinned }), now);
}

// ---------- 전체 불러오기 보조 ----------

/** "아직 다시 보지 못한, 지금 화면보다 아래 어딘가" 위치값 */
export const POS_UNKNOWN_BELOW = Number.MAX_SAFE_INTEGER;

/**
 * 위쪽에 예전 턴이 끼워지면 저장된 위치값(approxPos)이 낡아 새 질문이 틀린 순서로 들어간다.
 * 전체 불러오기가 맨 위 로딩을 마친 직후 호출해서 모든 위치를 "아래 어딘가"로 돌리고,
 * 위→아래 스캔이 새 좌표로 다시 채우게 한다. (위치를 지우면 merge가 '위치 정보 없음 → 맨 뒤' 규칙을 쓰므로 지우지 않는다)
 */
export function forgetPositions(layout: ConversationLayout, now = Date.now()): ConversationLayout {
  const blocks = Object.fromEntries(
    Object.entries(layout.blocks).map(([id, b]) => [id, { ...b, approxPos: POS_UNKNOWN_BELOW }]),
  );
  return { ...layout, blocks, updatedAt: now };
}

/**
 * 전체 불러오기를 끝까지 마친 뒤: 이번에 본 블록들의 대화 순서(order)를 새 위치값 순서로 바로잡는다.
 * 예전 불러오기에서 틀어진 order(→ 번호·'사라짐' 오판·이동 실패)를 고친다. 쓰던 order 값만 서로 바꿔 끼우므로
 * 안 본 블록과의 상대 위치는 유지되고, 그룹 안 배치(blockIds)는 건드리지 않는다.
 */
export function reorderByPos(layout: ConversationLayout, ids: Iterable<string>, now = Date.now()): ConversationLayout {
  const seen = [...ids]
    .map((id) => layout.blocks[id])
    .filter((b): b is BlockMeta => !!b && b.approxPos !== undefined && b.approxPos !== POS_UNKNOWN_BELOW);
  const orders = seen.map((b) => b.order).sort((a, b) => a - b);
  const byPos = [...seen].sort((a, b) => a.approxPos! - b.approxPos!);
  const blocks = { ...layout.blocks };
  let changed = false;
  byPos.forEach((b, i) => {
    if (b.order === orders[i]) return;
    blocks[b.id] = { ...b, order: orders[i]! };
    changed = true;
  });
  return changed ? { ...layout, blocks, updatedAt: now } : layout;
}
