import { describe, expect, it } from 'vitest';
import { nextStep } from '../../src/core/jump';

describe('nextStep', () => {
  it('첫 걸음은 기본 폭', () => expect(nextStep(999, 100, 10_000, null, 'up')).toBe(100));
  it('같은 방향이면 두 배, 최대치에서 멈춤', () => {
    expect(nextStep(100, 100, 10_000, 'up', 'up')).toBe(200);
    expect(nextStep(8000, 100, 10_000, 'down', 'down')).toBe(10_000);
  });
  it('방향이 뒤집히면 반, 기본 폭 밑으로는 안 내려감', () => {
    expect(nextStep(800, 100, 10_000, 'up', 'down')).toBe(400);
    expect(nextStep(150, 100, 10_000, 'down', 'up')).toBe(100);
  });
});
