// 그룹을 끌 때 포인터 위치 → 놓일 자리와 미리보기 선. DOM에서 잰 사각형만 받아서 테스트한다.
import type { GroupTarget } from '../../core/lanes';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface LaneBox {
  box: Box;
  /** 위→아래 순서 */
  groups: { id: string; box: Box }[];
}

/** h: 쌓기(가로 선), v: 새 레인(세로 선). 좌표는 사각형과 같은 기준 */
export interface DropLine {
  dir: 'h' | 'v';
  x: number;
  y: number;
  length: number;
}

/** 레인 왼쪽·오른쪽 가장자리에서 이만큼 안이면 새 레인 */
export const LANE_EDGE = 24;
/** 레인·그룹 사이 간격 (선을 그 가운데에 긋는다) */
const GAP = 8;

const centerX = (b: Box) => (b.left + b.right) / 2;
const distY = (b: Box, y: number) => (y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0);

export function dropAt(lanes: LaneBox[], x: number, y: number): { target: GroupTarget; line: DropLine } | null {
  if (!lanes.length) return null;
  // 포인터 가로 위치에 걸친 레인. 좁은 창처럼 레인이 세로로 쌓였으면 세로로 가장 가까운 것
  const across = lanes.filter((l) => x >= l.box.left && x <= l.box.right);
  const lane = across.sort((a, b) => distY(a.box, y) - distY(b.box, y))[0];
  const index = lane ? lanes.indexOf(lane) : -1;

  if (!lane || x < lane.box.left + LANE_EDGE || x > lane.box.right - LANE_EDGE) {
    // 레인 사이 빈 곳이나 레인 가장자리 → 그 자리에 새 레인
    const at = lane ? index + (x > centerX(lane.box) ? 1 : 0) : lanes.filter((l) => centerX(l.box) < x).length;
    const top = Math.min(...lanes.map((l) => l.box.top));
    const bottom = Math.max(...lanes.map((l) => l.box.bottom));
    const lineX = at < lanes.length ? lanes[at]!.box.left - GAP / 2 : lanes[lanes.length - 1]!.box.right + GAP / 2;
    const span = lane ?? { box: { top, bottom } };
    return { target: { newLane: at }, line: { dir: 'v', x: lineX, y: span.box.top, length: span.box.bottom - span.box.top } };
  }

  // 레인 안: 포인터 높이의 그룹(위쪽이면 첫 그룹, 아래 빈 곳이면 마지막 그룹), 위쪽 절반이면 위에 쌓기
  const group = lane.groups.find((g) => y < g.box.bottom) ?? lane.groups[lane.groups.length - 1];
  if (!group) return null;
  const after = y > (group.box.top + group.box.bottom) / 2;
  return {
    target: { stack: group.id, after },
    line: {
      dir: 'h',
      x: lane.box.left,
      y: after ? group.box.bottom + GAP / 2 : group.box.top - GAP / 2,
      length: lane.box.right - lane.box.left,
    },
  };
}
