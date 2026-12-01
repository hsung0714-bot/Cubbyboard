import { UNSORTED_ID, type ConversationLayout, type Group } from './model';

// 사용자가 배치를 바꾸는 순수 함수들. 바뀌면 updatedAt을 갱신한 새 객체, 변화가 없으면 같은 객체를 반환한다.

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

function withGroups(layout: ConversationLayout, groups: Group[], now: number): ConversationLayout {
  return { ...layout, groups, updatedAt: now };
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

/** 열 순서 변경. 미분류는 항상 0번에 고정 */
export function moveGroup(layout: ConversationLayout, groupId: string, toIndex: number, now = Date.now()): ConversationLayout {
  const from = layout.groups.findIndex((g) => g.id === groupId);
  if (from < 0 || groupId === UNSORTED_ID) return layout;
  const index = clamp(toIndex, 1, layout.groups.length - 1);
  if (index === from) return layout;
  const groups = [...layout.groups];
  const [moved] = groups.splice(from, 1);
  groups.splice(index, 0, moved!);
  return withGroups(layout, groups, now);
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
