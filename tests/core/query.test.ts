import { describe, expect, it } from 'vitest';
import { UNSORTED_ID, type BlockMeta, type ConversationLayout } from '../../src/core/model';
import { boardOrder, pinnedIds, searchBlocks } from '../../src/core/query';

const block = (id: string, order: number, extra: Partial<BlockMeta> = {}): BlockMeta => ({
  id,
  order,
  preview: `질문 ${id}`,
  pinned: false,
  ...extra,
});

const sample = (): ConversationLayout => ({
  version: 1,
  site: 'claude',
  conversationId: 'conv',
  groups: [
    { id: UNSORTED_ID, name: '미분류', blockIds: ['c', 'ghost'] },
    { id: 'g1', name: '그룹1', blockIds: ['b', 'a'] },
  ],
  lanes: [[UNSORTED_ID], ['g1']],
  blocks: {
    a: block('a', 1, { preview: 'React Hooks 질문', pinned: true }),
    b: block('b', 2, { customTitle: '배포 메모' }),
    c: block('c', 3, { preview: 'react  hook 은?', pinned: true }),
  },
  updatedAt: 0,
});

describe('boardOrder / pinnedIds', () => {
  it('열 순서 → 열 안 순서, 없는 블록은 건너뛴다', () => {
    expect(boardOrder(sample())).toEqual(['c', 'b', 'a']);
    expect(pinnedIds(sample())).toEqual(['c', 'a']);
  });
});

describe('searchBlocks', () => {
  it('대소문자·공백을 무시하고 보드 순서로 돌려준다', () => {
    expect(searchBlocks(sample(), 'REACT hook')).toEqual(['c', 'a']);
  });
  it('customTitle과 preview를 함께 찾는다', () => {
    expect(searchBlocks(sample(), '배포')).toEqual(['b']);
    expect(searchBlocks(sample(), '질문 b')).toEqual(['b']);
  });
  it('빈 검색어는 빈 결과', () => {
    expect(searchBlocks(sample(), '   ')).toEqual([]);
  });
});
