// 창 크기 조절 계산. DOM 없이 숫자만 다뤄서 테스트한다.

export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Limits {
  vw: number;
  vh: number;
  minW: number;
  minH: number;
  /** 화면 가장자리에 남기는 여백 */
  edge: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max));

/**
 * edge 쪽 변을 (dx, dy)만큼 끈 결과. 왼쪽·위쪽을 끌면 반대편 변은 고정된 채 위치와 크기가 같이 바뀐다.
 * 최소 크기와 화면 밖으로 나가지 않는 보정을 함께 한다.
 */
export function resizeRect(start: Rect, edge: Edge, dx: number, dy: number, l: Limits): Rect {
  let { x, y, width, height } = start;
  const right = start.x + start.width;
  const bottom = start.y + start.height;

  if (edge.includes('e')) width = clamp(start.width + dx, l.minW, l.vw - l.edge - start.x);
  if (edge.includes('w')) {
    x = clamp(start.x + dx, l.edge, right - l.minW);
    width = right - x;
  }
  if (edge.includes('s')) height = clamp(start.height + dy, l.minH, l.vh - l.edge - start.y);
  if (edge.includes('n')) {
    y = clamp(start.y + dy, l.edge, bottom - l.minH);
    height = bottom - y;
  }
  return { x, y, width, height };
}
