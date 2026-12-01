import { describe, expect, it } from 'vitest';
import { dropAt, type LaneBox } from '../../src/ui/board/lane-drop';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

// 레인 0: x 10~210, 그룹 a(10~110) b(118~300) / 레인 1: x 218~418, 그룹 c(10~200)
const wide: LaneBox[] = [
  { box: box(10, 10, 210, 300), groups: [{ id: 'a', box: box(10, 10, 210, 110) }, { id: 'b', box: box(10, 118, 210, 300) }] },
  { box: box(218, 10, 418, 200), groups: [{ id: 'c', box: box(218, 10, 418, 200) }] },
];

describe('dropAt', () => {
  it('그룹 위쪽 절반 → 그 위에 쌓기, 아래쪽 절반 → 아래에 쌓기 (가로 선)', () => {
    expect(dropAt(wide, 100, 30)).toEqual({ target: { stack: 'a', after: false }, line: { dir: 'h', x: 10, y: 6, length: 200 } });
    expect(dropAt(wide, 100, 100)?.target).toEqual({ stack: 'a', after: true });
    expect(dropAt(wide, 100, 250)?.target).toEqual({ stack: 'b', after: true });
  });

  it('레인 아래 빈 곳은 마지막 그룹 아래', () => {
    expect(dropAt(wide, 300, 280)?.target).toEqual({ stack: 'c', after: true });
  });

  it('레인 왼쪽·오른쪽 가장자리 → 그 자리에 새 레인 (세로 선)', () => {
    expect(dropAt(wide, 15, 50)).toEqual({ target: { newLane: 0 }, line: { dir: 'v', x: 6, y: 10, length: 290 } });
    expect(dropAt(wide, 205, 50)?.target).toEqual({ newLane: 1 });
    expect(dropAt(wide, 225, 50)?.target).toEqual({ newLane: 1 });
    expect(dropAt(wide, 410, 50)).toMatchObject({ target: { newLane: 2 }, line: { dir: 'v', x: 422 } });
  });

  it('레인 사이 빈 곳과 맨 오른쪽 바깥 → 새 레인', () => {
    expect(dropAt(wide, 214, 50)).toEqual({ target: { newLane: 1 }, line: { dir: 'v', x: 214, y: 10, length: 290 } });
    expect(dropAt(wide, 600, 50)?.target).toEqual({ newLane: 2 });
    expect(dropAt(wide, 0, 50)?.target).toEqual({ newLane: 0 });
  });

  it('좁은 창(레인이 세로로 쌓임)에서는 세로로 가까운 레인을 고른다', () => {
    const narrow: LaneBox[] = [
      { box: box(10, 10, 290, 100), groups: [{ id: 'a', box: box(10, 10, 290, 100) }] },
      { box: box(10, 108, 290, 300), groups: [{ id: 'b', box: box(10, 108, 290, 300) }] },
    ];
    expect(dropAt(narrow, 150, 120)?.target).toEqual({ stack: 'b', after: false });
    expect(dropAt(narrow, 150, 90)?.target).toEqual({ stack: 'a', after: true });
  });

  it('레인이 없으면 null', () => {
    expect(dropAt([], 0, 0)).toBeNull();
  });
});
