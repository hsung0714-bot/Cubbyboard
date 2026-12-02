import { describe, expect, it } from 'vitest';
import { UNSORTED_ID as U, createLayout, type ConversationLayout } from '../../src/core/model';
import { groupMoves, normalizeLanes, placeGroup } from '../../src/core/lanes';
import { createGroup, deleteGroup, moveBlock } from '../../src/core/layout-ops';
import { mergeSnapshot } from '../../src/core/merge';

const group = (id: string, blockIds: string[] = []) => ({ id, name: id, blockIds });

/** lanes 예: [[U, 'a'], ['b'], ['c', 'd']] */
const make = (lanes: string[][]): ConversationLayout => ({
  ...createLayout('claude', 'conv', 0),
  groups: lanes.flat().map((id) => group(id, id === U ? ['x'] : [])),
  lanes,
});
const order = (l: ConversationLayout) => l.groups.map((g) => g.id);

/** 불변 조건: 모든 그룹이 정확히 한 번, 빈 레인 없음, groups 순서 = lanes 펼친 순서 */
function expectValid(l: ConversationLayout) {
  const flat = l.lanes.flat();
  expect(new Set(flat).size).toBe(flat.length);
  expect([...flat].sort()).toEqual(l.groups.map((g) => g.id).sort());
  expect(l.lanes.every((lane) => lane.length > 0)).toBe(true);
  expect(order(l)).toEqual(flat);
}

describe('normalizeLanes (마이그레이션·복구)', () => {
  it('lanes가 없는 예전 배치는 그룹 하나 = 레인 하나, 순서 그대로', () => {
    const { lanes: _, ...old } = make([[U], ['a'], ['b']]);
    const l = normalizeLanes(old as ConversationLayout);
    expect(l.lanes).toEqual([[U], ['a'], ['b']]);
    expectValid(l);
  });

  it('고칠 게 없으면 같은 객체', () => {
    const s = make([[U, 'a'], ['b']]);
    expect(normalizeLanes(s)).toBe(s);
  });

  it('없는 그룹 ID·중복은 지우고, 빈 레인은 없애고, 빠진 그룹은 맨 뒤 새 레인으로', () => {
    const s = { ...make([[U, 'a'], ['b'], ['c']]), lanes: [[U, 'ghost'], [], ['b', U], ['ghost2']] };
    const l = normalizeLanes(s);
    expect(l.lanes).toEqual([[U], ['b'], ['a'], ['c']]);
    expectValid(l);
  });

  it('lanes가 배열이 아니거나 안에 이상한 값이 있어도 복구', () => {
    const base = make([[U], ['a']]);
    expect(normalizeLanes({ ...base, lanes: 'x' as unknown as string[][] }).lanes).toEqual([[U], ['a']]);
    expect(normalizeLanes({ ...base, lanes: [[U, 3], null, ['a']] as unknown as string[][] }).lanes).toEqual([[U], ['a']]);
  });

  it('groups 순서를 레인 펼친 순서로 맞춘다', () => {
    const s = { ...make([['a'], [U]]), groups: [group(U), group('a')] };
    expect(order(normalizeLanes(s))).toEqual(['a', U]);
  });
});

describe('그룹 만들기·삭제와 레인', () => {
  it('새 그룹은 맨 오른쪽 새 레인으로', () => {
    const l = createGroup(make([[U, 'a'], ['b']]), '새 그룹', 'n', 5);
    expect(l.lanes).toEqual([[U, 'a'], ['b'], ['n']]);
    expectValid(l);
  });

  it('그룹 삭제 시 레인에서 빠지고, 비면 레인도 없어진다', () => {
    expect(deleteGroup(make([[U, 'a'], ['b']]), 'a', 5).lanes).toEqual([[U], ['b']]);
    const l = deleteGroup(make([[U], ['b'], ['c']]), 'b', 5);
    expect(l.lanes).toEqual([[U], ['c']]);
    expectValid(l);
  });

  it('블록 이동·병합은 레인을 바꾸지 않는다', () => {
    const s = make([[U, 'a'], ['b']]);
    expect(moveBlock(s, 'x', 'b', 0, 5).lanes).toEqual(s.lanes);
    const merged = mergeSnapshot(s, [{ id: 'y', text: 'y', pos: 10 }], 5).layout;
    expect(merged.lanes).toBe(s.lanes);
  });
});

describe('placeGroup', () => {
  const s = () => make([[U, 'a'], ['b'], ['c', 'd']]);

  it('다른 그룹 위/아래에 쌓기', () => {
    expect(placeGroup(s(), 'b', { stack: 'a', after: false }, 5).lanes).toEqual([[U, 'b', 'a'], ['c', 'd']]);
    expect(placeGroup(s(), 'b', { stack: 'd', after: true }, 5).lanes).toEqual([[U, 'a'], ['c', 'd', 'b']]);
    const l = placeGroup(s(), 'c', { stack: U, after: false }, 5);
    expect(l.lanes).toEqual([['c', U, 'a'], ['b'], ['d']]);
    expect(l.updatedAt).toBe(5);
    expectValid(l);
  });

  it('새 레인 만들기 (옮기기 전 레인 번호 기준)', () => {
    expect(placeGroup(s(), 'a', { newLane: 0 }, 5).lanes).toEqual([['a'], [U], ['b'], ['c', 'd']]);
    expect(placeGroup(s(), 'a', { newLane: 2 }, 5).lanes).toEqual([[U], ['b'], ['a'], ['c', 'd']]);
    expect(placeGroup(s(), 'd', { newLane: 3 }, 5).lanes).toEqual([[U, 'a'], ['b'], ['c'], ['d']]);
    // 혼자 있던 레인을 옮기면 원래 레인은 사라진다
    expect(placeGroup(s(), 'b', { newLane: 0 }, 5).lanes).toEqual([['b'], [U, 'a'], ['c', 'd']]);
  });

  it('미분류도 옮길 수 있다', () => {
    expect(placeGroup(s(), U, { stack: 'd', after: true }, 5).lanes).toEqual([['a'], ['b'], ['c', 'd', U]]);
  });

  it('제자리·자기 자신·없는 그룹은 같은 객체', () => {
    const x = s();
    expect(placeGroup(x, 'a', { stack: U, after: true }, 5)).toBe(x);
    expect(placeGroup(x, 'b', { newLane: 1 }, 5)).toBe(x);
    expect(placeGroup(x, 'b', { newLane: 2 }, 5)).toBe(x);
    expect(placeGroup(x, 'a', { stack: 'a', after: true }, 5)).toBe(x);
    expect(placeGroup(x, 'nope', { newLane: 0 }, 5)).toBe(x);
    expect(placeGroup(x, 'a', { stack: 'nope', after: true }, 5)).toBe(x);
  });
});

describe('groupMoves (메뉴)', () => {
  const lanes = [[U, 'a'], ['b'], ['c', 'd', 'e']];
  const apply = (id: string, move: keyof ReturnType<typeof groupMoves>) =>
    placeGroup(make(lanes), id, groupMoves(lanes, id)[move]!, 5).lanes;

  it('불가능한 항목은 빠진다', () => {
    expect(Object.keys(groupMoves(lanes, U))).toEqual(['down', 'right', 'split']);
    expect(Object.keys(groupMoves(lanes, 'b'))).toEqual(['left', 'right']);
    expect(Object.keys(groupMoves(lanes, 'd')).sort()).toEqual(['down', 'left', 'split', 'up']);
    expect(groupMoves(lanes, 'nope')).toEqual({});
  });

  it('위로·아래로', () => {
    expect(apply('d', 'up')).toEqual([[U, 'a'], ['b'], ['d', 'c', 'e']]);
    expect(apply('d', 'down')).toEqual([[U, 'a'], ['b'], ['c', 'e', 'd']]);
  });

  it('왼쪽·오른쪽 레인으로 (그 레인 맨 아래로)', () => {
    expect(apply('b', 'left')).toEqual([[U, 'a', 'b'], ['c', 'd', 'e']]);
    expect(apply('b', 'right')).toEqual([[U, 'a'], ['c', 'd', 'e', 'b']]);
    expect(apply('a', 'right')).toEqual([[U], ['b', 'a'], ['c', 'd', 'e']]);
  });

  it('새 레인으로 분리 (바로 오른쪽)', () => {
    expect(apply('d', 'split')).toEqual([[U, 'a'], ['b'], ['c', 'e'], ['d']]);
    expect(apply(U, 'split')).toEqual([['a'], [U], ['b'], ['c', 'd', 'e']]);
  });
});
