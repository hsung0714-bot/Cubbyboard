import { describe, expect, it } from 'vitest';
import { DEFAULT_WINDOW } from '../../src/core/model';
import { dockPx, fitRect, migrateWindow, rectFor, toPx, toRatio } from '../../src/core/window';

describe('비율 ↔ px', () => {
  it('비율 × 화면 크기, 왕복하면 같은 값', () => {
    const ratio = { x: 0.5, y: 0.25, w: 0.3, h: 0.5 };
    expect(toPx(ratio, 1000, 800)).toEqual({ x: 500, y: 200, width: 300, height: 400 });
    expect(toRatio(toPx(ratio, 1000, 800), 1000, 800)).toEqual(ratio);
  });

  it('화면이 커지거나 작아지면 같은 비율로 따라간다', () => {
    const ratio = { x: 0.6, y: 0.1, w: 0.32, h: 0.7 };
    expect(rectFor(ratio, 1000, 1000)).toEqual({ x: 600, y: 100, width: 320, height: 700 });
    expect(rectFor(ratio, 2000, 1200)).toEqual({ x: 1200, y: 120, width: 640, height: 840 });
  });

  it('기본값은 오른쪽에 붙은 너비 약 32%, 높이 약 70%', () => {
    const r = rectFor(DEFAULT_WINDOW.rect, 1440, 900);
    expect(r.x + r.width).toBeGreaterThan(1440 - 40);
    expect(r.x + r.width).toBeLessThanOrEqual(1440 - 8);
    expect(r.width).toBeCloseTo(1440 * 0.32, 0);
    expect(r.height).toBe(630);
  });
});

describe('fitRect', () => {
  it('최소 280×200을 지킨다', () => {
    expect(fitRect({ x: 100, y: 100, width: 50, height: 50 }, 1000, 800)).toEqual({ x: 100, y: 100, width: 280, height: 200 });
    // 작은 화면에서 비율대로 줄어도 최소 크기 아래로는 안 간다
    expect(rectFor({ x: 0.1, y: 0.1, w: 0.2, h: 0.2 }, 800, 600)).toMatchObject({ width: 280, height: 200 });
  });

  it('화면 밖으로 나간 창은 안으로 끌어온다', () => {
    expect(fitRect({ x: 900, y: 700, width: 300, height: 300 }, 1000, 800)).toEqual({ x: 692, y: 492, width: 300, height: 300 });
    expect(fitRect({ x: -50, y: -50, width: 300, height: 300 }, 1000, 800)).toMatchObject({ x: 8, y: 8 });
  });

  it('화면보다 큰 창은 화면에 맞춘다 (최소 크기보다 화면이 우선)', () => {
    expect(fitRect({ x: 0, y: 0, width: 2000, height: 2000 }, 1000, 800)).toEqual({ x: 8, y: 8, width: 984, height: 784 });
    expect(fitRect({ x: 0, y: 0, width: 280, height: 200 }, 250, 150)).toEqual({ x: 8, y: 8, width: 234, height: 134 });
  });

  it('도킹 띠 높이: 최소 200, 최대 화면 80%', () => {
    expect(dockPx(0.3, 1000)).toBe(300);
    expect(dockPx(0.05, 1000)).toBe(200);
    expect(dockPx(0.95, 1000)).toBe(800);
  });
});

describe('migrateWindow', () => {
  it('저장된 값이 없으면 기본값, 마이그레이션 아님', () => {
    expect(migrateWindow(undefined, 1000, 800)).toEqual({ state: DEFAULT_WINDOW, migrated: false });
  });

  it('v2는 그대로', () => {
    const v2 = { ...DEFAULT_WINDOW, rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 }, collapsed: true };
    expect(migrateWindow(v2, 1000, 800)).toEqual({ state: v2, migrated: false });
  });

  it('예전 px 값을 지금 화면 대비 비율로 바꾼다', () => {
    const v1 = { open: false, mode: 'docked', x: 100, y: 80, width: 500, height: 400, dockHeight: 240, collapsed: true };
    const { state, migrated } = migrateWindow(v1, 1000, 800);
    expect(migrated).toBe(true);
    expect(state).toEqual({
      version: 2,
      open: false,
      mode: 'docked',
      collapsed: true,
      rect: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 },
      dockH: 0.3,
    });
  });

  it('예전 x=-1(자동 배치)은 오른쪽에 붙이고, 화면 밖 값은 보정한 뒤 바꾼다', () => {
    const auto = migrateWindow({ x: -1, y: 80, width: 520, height: 300, dockHeight: 240 }, 1000, 800).state;
    expect(toPx(auto.rect, 1000, 800)).toEqual({ x: 456, y: 80, width: 520, height: 300 });
    const off = migrateWindow({ x: 5000, y: 5000, width: 100, height: 100 }, 1000, 800).state;
    expect(toPx(off.rect, 1000, 800)).toEqual({ x: 712, y: 592, width: 280, height: 200 });
  });
});
