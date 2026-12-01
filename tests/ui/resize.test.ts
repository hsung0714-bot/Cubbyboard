import { describe, expect, it } from 'vitest';
import { resizeRect } from '../../src/ui/window/resize';

const L = { vw: 1000, vh: 800, minW: 220, minH: 140, edge: 8 };
const start = { x: 300, y: 200, width: 400, height: 300 }; // 오른쪽 700, 아래 500

describe('resizeRect', () => {
  it('오른쪽·아래는 위치 그대로 크기만 바뀐다', () => {
    expect(resizeRect(start, 'e', 50, 0, L)).toEqual({ ...start, width: 450 });
    expect(resizeRect(start, 's', 0, 40, L)).toEqual({ ...start, height: 340 });
    expect(resizeRect(start, 'se', 50, 40, L)).toEqual({ ...start, width: 450, height: 340 });
  });

  it('왼쪽·위쪽은 반대편 변을 고정한 채 위치와 크기가 같이 바뀐다', () => {
    const r = resizeRect(start, 'nw', -50, 30, L);
    expect(r).toEqual({ x: 250, y: 230, width: 450, height: 270 });
    expect(r.x + r.width).toBe(700);
    expect(r.y + r.height).toBe(500);
  });

  it('모서리 ne·sw', () => {
    expect(resizeRect(start, 'ne', 20, -20, L)).toEqual({ x: 300, y: 180, width: 420, height: 320 });
    expect(resizeRect(start, 'sw', 20, 20, L)).toEqual({ x: 320, y: 200, width: 380, height: 320 });
  });

  it('최소 크기 아래로 줄지 않고, 왼쪽에서 줄여도 오른쪽 변은 그대로', () => {
    const r = resizeRect(start, 'w', 1000, 0, L);
    expect(r.width).toBe(220);
    expect(r.x + r.width).toBe(700);
    expect(resizeRect(start, 'n', 0, 1000, L).height).toBe(140);
    expect(resizeRect(start, 'e', -1000, 0, L).width).toBe(220);
  });

  it('화면 밖으로 나가지 않는다', () => {
    expect(resizeRect(start, 'w', -1000, 0, L)).toMatchObject({ x: 8, width: 692 });
    expect(resizeRect(start, 'n', 0, -1000, L)).toMatchObject({ y: 8, height: 492 });
    expect(resizeRect(start, 'e', 1000, 0, L).width).toBe(1000 - 8 - 300);
    expect(resizeRect(start, 's', 0, 1000, L).height).toBe(800 - 8 - 200);
  });
});
