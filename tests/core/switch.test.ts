import { describe, expect, it } from 'vitest';
import { decideSync } from '../../src/core/switch';

const prevA = new Set(['a1', 'a2', 'a3']);

describe('decideSync', () => {
  it('주소의 대화와 배치의 대화가 다르면 전환부터 한다 (locationchange가 늦게 온 경우)', () => {
    expect(decideSync('B', 'A', ['b1', 'b2'], null)).toBe('switch');
    expect(decideSync(null, 'A', ['a1'], null)).toBe('switch');
  });

  it('전환 직후 화면에 이전 대화 질문만 남아 있으면 기다린다', () => {
    expect(decideSync('B', 'B', ['a1', 'a2'], prevA)).toBe('wait');
  });

  it('이전 대화 질문이 하나라도 섞여 있으면 기다린다 (이전 배치에 없던 질문까지 B로 새지 않게)', () => {
    expect(decideSync('B', 'B', ['a3', 'a9'], prevA)).toBe('wait');
  });

  it('새 대화 질문만 보이면 병합한다', () => {
    expect(decideSync('B', 'B', ['b1', 'b2'], prevA)).toBe('merge');
  });

  it('정착 대기가 끝났으면(prev 없음) 그대로 병합한다', () => {
    expect(decideSync('B', 'B', ['a1'], null)).toBe('merge');
  });
});
