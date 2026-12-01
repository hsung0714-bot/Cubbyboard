import type { BlockMeta } from './model';

/**
 * 두 이웃 사이에 들어갈 순서 값을 만든다.
 * 정수 순번을 쓰면 중간에 질문이 발견될 때마다 전부 다시 매겨야 해서 소수를 쓴다.
 */
export function orderBetween(prev?: number, next?: number): number {
  if (prev === undefined && next === undefined) return 1;
  if (prev === undefined) return (next as number) - 1;
  if (next === undefined) return prev + 1;
  return (prev + next) / 2;
}

/**
 * 블록 ID → 화면에 보여줄 대화 순번(1부터).
 * 사라진(missing) 블록은 번호를 받지 않아서, 남은 질문 번호가 실제 대화와 맞는다.
 */
export function displayNumbers(blocks: Record<string, BlockMeta>): Map<string, number> {
  const sorted = Object.values(blocks)
    .filter((b) => !b.missing)
    .sort((a, b) => a.order - b.order);
  return new Map(sorted.map((b, i) => [b.id, i + 1]));
}
