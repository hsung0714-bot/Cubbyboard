import { describe, expect, it } from 'vitest';
import { UNSORTED_ID, type BlockMeta, type ConversationLayout } from '../../src/core/model';
import {
  createGroup,
  deleteGroup,
  moveBlock,
  moveGroup,
  renameGroup,
  sortGroupByConversation,
  renameBlock,
  setBlockColor,
  setGroupColor,
  togglePin,
} from '../../src/core/layout-ops';

const block = (id: string, order: number): BlockMeta => ({ id, order, preview: id, pinned: false });

/** 미분류 [a, b], g1 [c, d], g2 [] */
const sample = (): ConversationLayout => ({
  version: 1,
  site: 'claude',
  conversationId: 'conv',
  groups: [
    { id: UNSORTED_ID, name: '미분류', blockIds: ['a', 'b'] },
    { id: 'g1', name: '그룹1', blockIds: ['c', 'd'] },
    { id: 'g2', name: '그룹2', blockIds: [] },
  ],
  blocks: { a: block('a', 1), b: block('b', 2), c: block('c', 3), d: block('d', 4) },
  updatedAt: 0,
});

const ids = (l: ConversationLayout) => Object.fromEntries(l.groups.map((g) => [g.id, g.blockIds]));
const order = (l: ConversationLayout) => l.groups.map((g) => g.id);

describe('createGroup', () => {
  it('맨 끝에 빈 그룹을 추가한다', () => {
    const l = createGroup(sample(), '새 그룹', 'g3', 5);
    expect(order(l)).toEqual([UNSORTED_ID, 'g1', 'g2', 'g3']);
    expect(l.groups[3]).toEqual({ id: 'g3', name: '새 그룹', blockIds: [] });
    expect(l.updatedAt).toBe(5);
  });
  it('이미 있는 id면 그대로', () => {
    const s = sample();
    expect(createGroup(s, 'x', 'g1', 5)).toBe(s);
  });
});

describe('renameGroup', () => {
  it('이름을 바꾼다(앞뒤 공백 제거)', () => {
    const l = renameGroup(sample(), 'g1', '  공부 ', 5);
    expect(l.groups[1]!.name).toBe('공부');
    expect(l.updatedAt).toBe(5);
  });
  it('미분류·없는 id·빈 이름·같은 이름은 그대로', () => {
    const s = sample();
    expect(renameGroup(s, UNSORTED_ID, 'x', 5)).toBe(s);
    expect(renameGroup(s, 'nope', 'x', 5)).toBe(s);
    expect(renameGroup(s, 'g1', '   ', 5)).toBe(s);
    expect(renameGroup(s, 'g1', '그룹1', 5)).toBe(s);
  });
});

describe('deleteGroup', () => {
  it('안의 블록은 미분류 맨 끝으로 돌아간다', () => {
    const l = deleteGroup(sample(), 'g1', 5);
    expect(ids(l)).toEqual({ [UNSORTED_ID]: ['a', 'b', 'c', 'd'], g2: [] });
    expect(l.updatedAt).toBe(5);
  });
  it('미분류 삭제 시도와 없는 id는 그대로', () => {
    const s = sample();
    expect(deleteGroup(s, UNSORTED_ID, 5)).toBe(s);
    expect(deleteGroup(s, 'nope', 5)).toBe(s);
  });
});

describe('moveBlock', () => {
  it('같은 열 안에서 순서를 바꾼다', () => {
    const l = moveBlock(sample(), 'a', UNSORTED_ID, 1, 5);
    expect(ids(l)[UNSORTED_ID]).toEqual(['b', 'a']);
    expect(l.updatedAt).toBe(5);
  });
  it('다른 열로 옮긴다', () => {
    const l = moveBlock(sample(), 'a', 'g1', 1, 5);
    expect(ids(l)).toEqual({ [UNSORTED_ID]: ['b'], g1: ['c', 'a', 'd'], g2: [] });
  });
  it('빈 열로 옮긴다', () => {
    expect(ids(moveBlock(sample(), 'c', 'g2', 0, 5)).g2).toEqual(['c']);
  });
  it('범위 밖 index는 양끝으로 맞춘다', () => {
    expect(ids(moveBlock(sample(), 'a', 'g1', 99, 5)).g1).toEqual(['c', 'd', 'a']);
    expect(ids(moveBlock(sample(), 'd', 'g1', -3, 5)).g1).toEqual(['d', 'c']);
  });
  it('자리가 그대로거나 없는 id면 같은 객체', () => {
    const s = sample();
    expect(moveBlock(s, 'a', UNSORTED_ID, 0, 5)).toBe(s);
    expect(moveBlock(s, 'b', UNSORTED_ID, 99, 5)).toBe(s);
    expect(moveBlock(s, 'zzz', 'g1', 0, 5)).toBe(s);
    expect(moveBlock(s, 'a', 'nope', 0, 5)).toBe(s);
  });
});

describe('moveGroup', () => {
  it('열 순서를 바꾼다', () => {
    const l = moveGroup(sample(), 'g2', 1, 5);
    expect(order(l)).toEqual([UNSORTED_ID, 'g2', 'g1']);
    expect(l.updatedAt).toBe(5);
  });
  it('다른 그룹을 0번(미분류 앞)으로 옮길 수 있다', () => {
    expect(order(moveGroup(sample(), 'g2', 0, 5))).toEqual(['g2', UNSORTED_ID, 'g1']);
    expect(order(moveGroup(sample(), 'g1', -3, 5))).toEqual(['g1', UNSORTED_ID, 'g2']);
    expect(order(moveGroup(sample(), 'g1', 99, 5))).toEqual([UNSORTED_ID, 'g2', 'g1']);
  });
  it('미분류도 옮길 수 있다', () => {
    expect(order(moveGroup(sample(), UNSORTED_ID, 2, 5))).toEqual(['g1', 'g2', UNSORTED_ID]);
  });
  it('없는 id·같은 자리는 그대로', () => {
    const s = sample();
    expect(moveGroup(s, UNSORTED_ID, 0, 5)).toBe(s);
    expect(moveGroup(s, 'nope', 1, 5)).toBe(s);
    expect(moveGroup(s, 'g1', 1, 5)).toBe(s);
  });
});

describe('sortGroupByConversation', () => {
  it('order 오름차순으로 정렬한다', () => {
    const s = moveBlock(sample(), 'a', UNSORTED_ID, 1, 1);
    const l = sortGroupByConversation(s, UNSORTED_ID, 5);
    expect(ids(l)[UNSORTED_ID]).toEqual(['a', 'b']);
    expect(l.updatedAt).toBe(5);
  });
  it('이미 정렬돼 있거나 없는 id면 그대로', () => {
    const s = sample();
    expect(sortGroupByConversation(s, 'g1', 5)).toBe(s);
    expect(sortGroupByConversation(s, 'nope', 5)).toBe(s);
  });
});

describe('renameBlock', () => {
  it('customTitle을 설정한다(앞뒤 공백 제거), 그룹 순서는 그대로', () => {
    const s = sample();
    const l = renameBlock(s, 'a', ' 제목 ', 5);
    expect(l.blocks.a!.customTitle).toBe('제목');
    expect(l.groups).toBe(s.groups);
    expect(l.updatedAt).toBe(5);
  });
  it('빈 값이면 customTitle을 지운다', () => {
    const l = renameBlock(renameBlock(sample(), 'a', 'x', 1), 'a', '  ', 5);
    expect('customTitle' in l.blocks.a!).toBe(false);
  });
  it('같은 값·없는 id는 그대로', () => {
    const s = sample();
    expect(renameBlock(s, 'a', '', 5)).toBe(s);
    expect(renameBlock(s, 'nope', 'x', 5)).toBe(s);
    const t = renameBlock(s, 'a', 'x', 1);
    expect(renameBlock(t, 'a', 'x', 5)).toBe(t);
  });
});

describe('setBlockColor', () => {
  it('색을 설정하고 지운다', () => {
    const l = setBlockColor(sample(), 'a', '#E5484D', 5);
    expect(l.blocks.a!.color).toBe('#E5484D');
    expect('color' in setBlockColor(l, 'a', undefined, 6).blocks.a!).toBe(false);
  });
  it('같은 색·없는 id는 그대로', () => {
    const s = sample();
    expect(setBlockColor(s, 'a', undefined, 5)).toBe(s);
    expect(setBlockColor(s, 'nope', '#fff', 5)).toBe(s);
  });
});

describe('setGroupColor', () => {
  it('색을 설정하고 지우며 블록·순서는 그대로', () => {
    const l = setGroupColor(sample(), 'g1', '#30A46C', 5);
    expect(l.groups[1]).toEqual({ id: 'g1', name: '그룹1', color: '#30A46C', blockIds: ['c', 'd'] });
    expect(order(l)).toEqual([UNSORTED_ID, 'g1', 'g2']);
    expect(l.updatedAt).toBe(5);
    expect('color' in setGroupColor(l, 'g1', undefined, 6).groups[1]!).toBe(false);
  });
  it('미분류도 색을 정할 수 있다', () => {
    expect(setGroupColor(sample(), UNSORTED_ID, '#3E8EE0', 5).groups[0]!.color).toBe('#3E8EE0');
  });
  it('같은 색·없는 id는 그대로', () => {
    const s = sample();
    expect(setGroupColor(s, 'g1', undefined, 5)).toBe(s);
    expect(setGroupColor(s, 'nope', '#fff', 5)).toBe(s);
    const c = setGroupColor(s, 'g1', '#fff', 5);
    expect(setGroupColor(c, 'g1', '#fff', 6)).toBe(c);
  });
});

describe('togglePin', () => {
  it('핀을 켜고 끄며 그룹 순서는 그대로', () => {
    const s = sample();
    const l = togglePin(s, 'c', 5);
    expect(l.blocks.c!.pinned).toBe(true);
    expect(l.groups).toBe(s.groups);
    expect(togglePin(l, 'c', 6).blocks.c!.pinned).toBe(false);
  });
  it('없는 id는 그대로', () => {
    const s = sample();
    expect(togglePin(s, 'nope', 5)).toBe(s);
  });
});
