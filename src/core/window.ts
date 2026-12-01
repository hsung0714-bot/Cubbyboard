// 보드 창 위치·크기: 저장은 화면 대비 비율, 그릴 때는 px. DOM 없이 숫자만 다뤄서 테스트한다.
import { DEFAULT_WINDOW, type RatioRect, type WindowState } from './model';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const MIN_W = 280;
export const MIN_H = 200;
/** 화면 가장자리에 남기는 여백 */
export const EDGE = 8;
/** 도킹 띠는 화면 높이의 이 비율까지 */
export const DOCK_MAX = 0.8;

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max));

export function toPx(r: RatioRect, vw: number, vh: number): Rect {
  return { x: Math.round(r.x * vw), y: Math.round(r.y * vh), width: Math.round(r.w * vw), height: Math.round(r.h * vh) };
}

export function toRatio(r: Rect, vw: number, vh: number): RatioRect {
  return { x: r.x / vw, y: r.y / vh, w: r.width / vw, h: r.height / vh };
}

/** 최소 크기(280×200)를 지키고 화면 안에 들어오게 보정. 화면이 최소 크기보다 작으면 화면에 맞춘다 */
export function fitRect(r: Rect, vw: number, vh: number): Rect {
  const width = Math.max(0, Math.min(Math.max(r.width, MIN_W), vw - EDGE * 2));
  const height = Math.max(0, Math.min(Math.max(r.height, MIN_H), vh - EDGE * 2));
  return {
    x: clamp(r.x, EDGE, vw - width - EDGE),
    y: clamp(r.y, EDGE, vh - height - EDGE),
    width,
    height,
  };
}

/** 저장된 비율 → 지금 화면의 px (보정 포함) */
export const rectFor = (r: RatioRect, vw: number, vh: number) => fitRect(toPx(r, vw, vh), vw, vh);

export const dockPx = (ratio: number, vh: number) => Math.round(clamp(ratio * vh, MIN_H, vh * DOCK_MAX));

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/**
 * 저장된 창 상태를 읽는다. 버전 없는 예전 값(px)은 지금 화면 크기 기준 비율로 바꾸고 migrated를 켠다.
 */
export function migrateWindow(raw: unknown, vw: number, vh: number): { state: WindowState; migrated: boolean } {
  if (!raw || typeof raw !== 'object') return { state: DEFAULT_WINDOW, migrated: false };
  const r = raw as Record<string, unknown>;
  if (r.version === 2) return { state: { ...DEFAULT_WINDOW, ...(r as Partial<WindowState>) }, migrated: false };

  // v1: { x, y, width, height, dockHeight } px. x가 -1이면 '오른쪽 위 자동 배치'였다
  const width = num(r.width, 520);
  const height = num(r.height, 300);
  const x = num(r.x, -1);
  const px = fitRect({ x: x < 0 ? vw - width - 24 : x, y: num(r.y, 80), width, height }, vw, vh);
  return {
    state: {
      ...DEFAULT_WINDOW,
      open: typeof r.open === 'boolean' ? r.open : DEFAULT_WINDOW.open,
      mode: r.mode === 'docked' ? 'docked' : 'floating',
      collapsed: r.collapsed === true,
      rect: toRatio(px, vw, vh),
      dockH: clamp(num(r.dockHeight, 240) / vh, 0, DOCK_MAX),
    },
    migrated: true,
  };
}
