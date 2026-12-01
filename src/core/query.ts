import type { ConversationLayout } from './model';

// 보드를 읽기만 하는 질의. 결과는 보여주기용이며 배치를 바꾸지 않는다.

/** 보드에 보이는 순서(열 순서 → 열 안 순서)의 블록 ID */
export function boardOrder(layout: ConversationLayout): string[] {
  return layout.groups.flatMap((g) => g.blockIds).filter((id) => layout.blocks[id]);
}

export function pinnedIds(layout: ConversationLayout): string[] {
  return boardOrder(layout).filter((id) => layout.blocks[id]!.pinned);
}

/** 대소문자·공백 무시 */
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '');

/** customTitle과 preview를 함께 검색. 보드 순서로 돌려준다. 빈 검색어면 빈 배열 */
export function searchBlocks(layout: ConversationLayout, query: string): string[] {
  const q = normalize(query);
  if (!q) return [];
  return boardOrder(layout).filter((id) => {
    const b = layout.blocks[id]!;
    return normalize(`${b.customTitle ?? ''}\n${b.preview}`).includes(q);
  });
}
