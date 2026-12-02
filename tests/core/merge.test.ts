import { describe, expect, it } from 'vitest';
import { createLayout, UNSORTED_ID, type ConversationLayout, type RenderedQuestion } from '../../src/core/model';
import { inferMissing, mergeRuns, mergeSnapshot, splitRuns } from '../../src/core/merge';
import { displayNumbers, orderBetween } from '../../src/core/order';
import { planJump } from '../../src/core/jump';
import { createGroup, forgetPositions, moveBlock } from '../../src/core/layout-ops';
import { placeGroup } from '../../src/core/lanes';

const q = (id: string, pos: number, text = `질문 ${id}`, run?: number): RenderedQuestion => ({ id, pos, text, run });
const r = (run: number, x: RenderedQuestion): RenderedQuestion => ({ ...x, run });
const empty = () => createLayout('claude', 'conv', 0);
const unsorted = (l: ConversationLayout) => l.groups.find((g) => g.id === UNSORTED_ID)!.blockIds;
const numbers = (l: ConversationLayout) => {
  const n = displayNumbers(l.blocks);
  return Object.fromEntries([...n.entries()]);
};

describe('orderBetween', () => {
  it('이웃에 따라 순서 값을 만든다', () => {
    expect(orderBetween()).toBe(1);
    expect(orderBetween(3)).toBe(4);
    expect(orderBetween(undefined, 3)).toBe(2);
    expect(orderBetween(1, 2)).toBe(1.5);
  });
});

describe('mergeSnapshot', () => {
  it('빈 배치에 첫 스냅샷이 들어오면 위치 순서대로 미분류에 쌓인다', () => {
    const { layout, added } = mergeSnapshot(empty(), [q('b', 200), q('a', 100), q('c', 300)], 1);
    expect(added).toEqual(['a', 'b', 'c']);
    expect(unsorted(layout)).toEqual(['a', 'b', 'c']);
    expect(numbers(layout)).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('새로 보낸 질문은 미분류 맨 끝에 붙는다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('b', 200)], 1).layout;
    l = mergeSnapshot(l, [q('b', 200), q('c', 300)], 2).layout;
    expect(unsorted(l)).toEqual(['a', 'b', 'c']);
    expect(numbers(l)).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('위로 스크롤해서 뒤늦게 발견한 예전 질문은 대화 순서상 앞에 들어간다', () => {
    // 처음엔 화면 아래쪽 c, d만 보임
    let l = mergeSnapshot(empty(), [q('c', 300), q('d', 400)], 1).layout;
    // 위로 스크롤하니 a, b, c가 보임
    l = mergeSnapshot(l, [q('a', 100), q('b', 200), q('c', 300)], 2).layout;
    expect(numbers(l)).toEqual({ a: 1, b: 2, c: 3, d: 4 });
    expect(unsorted(l)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('맨 아래부터 본 뒤, 겹치는 질문 없이 위쪽만 보여도 대화 순서상 앞에 들어간다 (지연 로딩)', () => {
    let l = mergeSnapshot(empty(), [q('c', 5000), q('d', 5400)], 1).layout;
    l = mergeSnapshot(l, [q('a', 100)], 2).layout; // 맨 위: 아는 질문이 하나도 안 보임
    l = mergeSnapshot(l, [q('b', 1500)], 3).layout; // 내려가며 중간
    expect(numbers(l)).toEqual({ a: 1, b: 2, c: 3, d: 4 });
    expect(unsorted(l)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('사용자가 바꾼 미분류 순서는 새 블록이 들어와도 유지된다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300)], 1).layout;
    // 사용자가 미분류를 c, a, b로 재배치
    l = { ...l, groups: [{ ...l.groups[0]!, blockIds: ['c', 'a', 'b'] }] };
    l = mergeSnapshot(l, [q('c', 300), q('d', 400)], 2).layout;
    expect(unsorted(l).slice(0, 3)).toEqual(['c', 'a', 'b']);
    expect(unsorted(l)).toContain('d');
  });

  it('미분류가 0번이 아니어도 새 질문은 미분류로 들어간다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100)], 1).layout;
    l = createGroup(l, '기술', 'g1', 2);
    l = moveBlock(l, 'a', 'g1', 0, 3);
    l = placeGroup(l, UNSORTED_ID, { newLane: 2 }, 4);
    expect(l.groups.map((g) => g.id)).toEqual(['g1', UNSORTED_ID]);
    l = mergeSnapshot(l, [q('a', 100), q('b', 200)], 5).layout;
    expect(unsorted(l)).toEqual(['b']);
    expect(l.groups[0]!.blockIds).toEqual(['a']);
  });

  it('다른 그룹으로 옮긴 블록은 다시 렌더링돼도 미분류로 돌아오지 않는다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('b', 200)], 1).layout;
    l = {
      ...l,
      groups: [
        { ...l.groups[0]!, blockIds: ['b'] },
        { id: 'g1', name: '기술', blockIds: ['a'] },
      ],
    };
    const r = mergeSnapshot(l, [q('a', 120), q('b', 220)], 2);
    expect(r.added).toEqual([]);
    expect(r.layout.groups[1]!.blockIds).toEqual(['a']);
    expect(unsorted(r.layout)).toEqual(['b']);
    expect(r.layout.blocks.a!.approxPos).toBe(120);
  });

  it('기존 두 블록 사이에서 발견된 질문(수정으로 생긴 질문 등)은 그 사이 순서를 받는다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('c', 300)], 1).layout;
    l = mergeSnapshot(l, [q('a', 100), q('b', 200), q('c', 300)], 2).layout;
    expect(numbers(l)).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('변화가 없으면 changed가 false이고 같은 객체를 돌려준다', () => {
    const l = mergeSnapshot(empty(), [q('a', 100)], 1).layout;
    const r = mergeSnapshot(l, [q('a', 100)], 2);
    expect(r.changed).toBe(false);
    expect(r.layout).toBe(l);
  });
});

describe('inferMissing', () => {
  it('렌더링 구간 안에 있어야 할 블록이 없으면 missing으로 표시한다', () => {
    const l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300)], 1).layout;
    const r = inferMissing(l, ['a', 'c']);
    expect(r.changed).toBe(true);
    expect(r.layout.blocks.b!.missing).toBe(true);
  });

  it('렌더링 구간 밖의 블록은 missing으로 보지 않는다(가상화로 안 그려진 것)', () => {
    const l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300), q('d', 400)], 1).layout;
    const r = inferMissing(l, ['b', 'c']);
    expect(r.changed).toBe(false);
  });

  it('missing 블록이 다시 렌더링되면 병합 때 해제된다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300)], 1).layout;
    l = inferMissing(l, ['a', 'c']).layout;
    l = mergeSnapshot(l, [q('a', 100), q('b', 200), q('c', 300)], 2).layout;
    expect(l.blocks.b!.missing).toBe(false);
  });
});

describe('planJump', () => {
  const l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300), q('d', 400), q('e', 500)], 1).layout;

  it('렌더링돼 있으면 found', () => expect(planJump(l, 'c', ['b', 'c'])).toBe('found'));
  it('구간보다 앞이면 up', () => expect(planJump(l, 'a', ['c', 'd'])).toBe('up'));
  it('구간보다 뒤면 down', () => expect(planJump(l, 'e', ['b', 'c'])).toBe('down'));
  it('구간 안인데 없으면 gone', () => expect(planJump(l, 'c', ['b', 'd'])).toBe('gone'));
  it('기준이 없으면 unknown', () => expect(planJump(l, 'c', [])).toBe('unknown'));
});

describe('displayNumbers', () => {
  it('사라진 블록은 번호를 받지 않는다', () => {
    let l = mergeSnapshot(empty(), [q('a', 100), q('b', 200), q('c', 300)], 1).layout;
    l = inferMissing(l, ['a', 'c']).layout;
    expect(numbers(l)).toEqual({ a: 1, c: 2 });
  });
});

describe('splitRuns + mergeRuns (항상 그려진 마지막 턴)', () => {
  it('멀리 떨어진 고정 턴 때문에 중간 질문을 사라짐으로 보지 않는다', () => {
    const all = Array.from({ length: 10 }, (_, i) => q(`t${i}`, i * 300));
    let l = mergeSnapshot(empty(), all, 1).layout; // 10개 모두 앎
    // 맨 위 3개 + 고정된 마지막 턴만 렌더링
    const rendered = [r(0, all[0]!), r(0, all[1]!), r(0, all[2]!), r(1, all[9]!)];
    const runs = splitRuns(rendered);
    expect(runs.map((r) => r.map((x) => x.id))).toEqual([['t0', 't1', 't2'], ['t9']]);
    l = mergeRuns(l, runs, 2).layout;
    expect(Object.values(l.blocks).filter((b) => b.missing)).toEqual([]);
  });

  it('고정 턴이 화면 구간과 가까워도 구간 번호가 다르면 사이를 사라짐으로 보지 않는다', () => {
    const all = Array.from({ length: 6 }, (_, i) => q(`t${i}`, i * 300));
    let l = mergeSnapshot(empty(), all, 1).layout;
    l = mergeRuns(l, splitRuns([r(0, all[1]!), r(0, all[2]!), r(1, all[5]!)]), 2).layout;
    expect(Object.values(l.blocks).filter((b) => b.missing)).toEqual([]);
  });

  it('처음 보는 대화에서도 고정 턴이 순서를 망치지 않는다', () => {
    const rendered = [q('t0', 0, 'a', 0), q('t1', 300, 'b', 0), q('t9', 2700, 'c', 1)];
    let l = mergeRuns(empty(), splitRuns(rendered), 1).layout;
    l = mergeRuns(l, splitRuns([q('t4', 1200, 'd', 0), q('t5', 1500, 'e', 0), q('t9', 2700, 'c', 1)]), 2).layout;
    expect(numbers(l)).toEqual({ t0: 1, t1: 2, t4: 3, t5: 4, t9: 5 });
  });

  it('같은 구간 안에서 사라진 질문은 여전히 잡아낸다', () => {
    let l = mergeSnapshot(empty(), [q('a', 0), q('b', 300), q('c', 600)], 1).layout;
    l = mergeRuns(l, splitRuns([q('a', 0), q('c', 600)]), 2).layout;
    expect(l.blocks.b!.missing).toBe(true);
  });
});

describe('전체 불러오기: 위쪽 턴이 나중에 끼워진 경우 (Gemini 등)', () => {
  // 처음 로드된 구간 c, d → 맨 위로 가니 a, b가 2000px 분량 끼워져 c의 저장 위치(300)가 낡음
  const start = () => mergeSnapshot(empty(), [q('c', 300), q('d', 700)], 1).layout;

  it('위치를 잊지 않으면 순서가 틀어진다 (보정이 필요한 이유)', () => {
    let l = mergeSnapshot(start(), [q('a', 100)], 2).layout;
    l = mergeSnapshot(l, [q('b', 1500)], 3).layout;
    expect(numbers(l)).not.toEqual({ a: 1, b: 2, c: 3, d: 4 });
  });

  it('맨 위 로딩 뒤 forgetPositions를 하면 위→아래 스캔에서 순서가 맞다', () => {
    let l = forgetPositions(start(), 2);
    l = mergeSnapshot(l, [q('a', 100)], 3).layout; // 맨 위: 아는 질문 없음
    l = mergeSnapshot(l, [q('b', 1500)], 4).layout; // 내려가며: 겹치는 질문 없음
    l = mergeSnapshot(l, [q('c', 2300), q('d', 2700)], 5).layout;
    expect(numbers(l)).toEqual({ a: 1, b: 2, c: 3, d: 4 });
    expect(unsorted(l)).toEqual(['a', 'b', 'c', 'd']);
  });
});
