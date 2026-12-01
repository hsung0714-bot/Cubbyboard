// 대화 전환 중 다른 대화의 질문이 섞이지 않게 동기화 여부를 정한다.

/**
 * - switch: 주소의 대화와 지금 배치의 대화가 다름 → 병합하지 말고 대화 전환부터
 * - wait: 전환 직후인데 화면에 아직 이전 대화 질문이 남아 있음 → 이번 동기화는 건너뜀
 * - merge: 정상 병합
 */
export type SyncDecision = 'switch' | 'wait' | 'merge';

export function decideSync(
  urlConversationId: string | null,
  layoutConversationId: string,
  renderedIds: string[],
  /** 정착 대기 중이면 직전 대화 배치의 블록 ID, 아니면 null */
  settlingPrevIds: ReadonlySet<string> | null,
): SyncDecision {
  if (urlConversationId !== layoutConversationId) return 'switch';
  // 블록 ID는 대화마다 고유하므로 이전 대화 ID가 하나라도 보이면 아직 화면이 안 바뀐 것
  if (settlingPrevIds && renderedIds.some((id) => settlingPrevIds.has(id))) return 'wait';
  return 'merge';
}
