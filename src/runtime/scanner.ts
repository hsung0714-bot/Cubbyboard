import type { SiteAdapter } from '../adapters';

const STEP_RATIO = 0.7;
const SETTLE_MS = 150;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ScanResult {
  /** 끝까지 훑었는지 (취소·실패면 false) */
  completed: boolean;
  /** 스캔 중 한 번이라도 렌더링된 블록 ID */
  seen: Set<string>;
}

/**
 * 채팅을 맨 위부터 아래까지 화면 70%씩 내리며 매 단계 동기화해서 가상화로 숨은 질문까지 모은다.
 * 끝나거나 취소되면 원래 스크롤 위치로 돌아간다.
 */
export async function scanAll(
  adapter: SiteAdapter,
  sync: () => string[],
  onProgress: (ratio: number) => void,
  signal: { cancelled: boolean },
): Promise<ScanResult> {
  const seen = new Set<string>();
  const collect = () => sync().forEach((id) => seen.add(id));

  const container = adapter.getScrollContainer();
  if (!adapter.virtualized || !container) {
    collect();
    return { completed: !adapter.virtualized, seen }; // 가상화인데 스크롤 컨테이너가 없으면 실패
  }

  const startTop = container.scrollTop;
  try {
    container.scrollTop = 0;
    for (;;) {
      await sleep(SETTLE_MS);
      if (signal.cancelled) return { completed: false, seen };
      collect();

      const max = container.scrollHeight - container.clientHeight;
      onProgress(max > 0 ? Math.min(container.scrollTop / max, 1) : 1);
      if (container.scrollTop >= max - 1) return { completed: true, seen };

      const before = container.scrollTop;
      container.scrollTop = before + container.clientHeight * STEP_RATIO;
      if (container.scrollTop === before) return { completed: true, seen }; // 더 내려가지 않음 = 끝
    }
  } finally {
    container.scrollTop = startTop;
  }
}
