import type { SiteAdapter } from '../adapters';

const STEP_RATIO = 0.7;
const SETTLE_MS = 150;
/** 맨 위에서 지연 로딩이 끝나길(scrollHeight가 멈추길) 기다리는 최대 시간 */
const TOP_LOAD_MAX_MS = 20_000;
/** 이만큼 scrollHeight가 그대로면 위쪽 로딩이 끝난 것으로 본다 (네트워크로 불러오는 Gemini 등) */
const TOP_STABLE_MS = 1000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ScanResult {
  /** 끝까지 훑었는지 (취소·실패면 false) */
  completed: boolean;
  /** 스캔 중 한 번이라도 렌더링된 블록 ID */
  seen: Set<string>;
}

/**
 * 채팅을 맨 위부터 아래까지 화면 70%씩 내리며 매 단계 동기화해서 가상화로 숨은 질문까지 모은다.
 * 사이트·가상화 여부와 상관없이 같은 방식으로 실제 스크롤한다(ChatGPT도 긴 대화는 가상화됨).
 * 끝나거나 취소되면 원래 스크롤 위치로 돌아간다.
 */
export async function scanAll(
  adapter: SiteAdapter,
  sync: () => string[],
  onProgress: (ratio: number) => void,
  signal: { cancelled: boolean },
  /** 맨 위 로딩이 끝난 직후, 첫 수집 전에 한 번 (저장된 위치 보정용) */
  onTopReady: () => void = () => {},
): Promise<ScanResult> {
  const seen = new Set<string>();
  const collect = () => sync().forEach((id) => seen.add(id));

  const container = adapter.getScrollContainer();
  if (!container) {
    collect();
    return { completed: false, seen }; // 스크롤할 곳을 못 찾으면 '못 본 블록 = 사라짐' 판정을 하지 않는다
  }

  const startTop = container.scrollTop;
  try {
    // 맨 위: 위쪽 지연 로딩으로 scrollHeight가 더 늘지 않을 때까지 기다린다
    const until = Date.now() + TOP_LOAD_MAX_MS;
    let lastHeight = -1;
    let stableSince = Date.now();
    let topLoaded = false;
    while (Date.now() < until) {
      container.scrollTop = 0; // 위에 내용이 붙으면 스크롤 위치가 밀리므로 매번 다시 맨 위로
      // 로딩이 끝나기 전엔 병합하지 않는다(위치가 계속 밀리는 중이라)
      await sleep(SETTLE_MS);
      if (signal.cancelled) return { completed: false, seen };
      if (container.scrollHeight !== lastHeight) {
        lastHeight = container.scrollHeight;
        stableSince = Date.now();
      } else if (Date.now() - stableSince >= TOP_STABLE_MS) {
        topLoaded = true;
        break;
      }
    }
    onTopReady();
    collect();

    for (;;) {
      const max = container.scrollHeight - container.clientHeight;
      onProgress(max > 0 ? Math.min(container.scrollTop / max, 1) : 1);
      // 맨 위 로딩이 시간 안에 안 끝났으면 못 불러온 예전 질문이 있을 수 있어 '사라짐' 판정을 하지 않는다
      if (container.scrollTop >= max - 1) return { completed: topLoaded, seen };

      const before = container.scrollTop;
      container.scrollTop = before + container.clientHeight * STEP_RATIO;
      if (container.scrollTop === before) return { completed: topLoaded, seen }; // 더 내려가지 않음 = 끝

      await sleep(SETTLE_MS);
      if (signal.cancelled) return { completed: false, seen };
      collect();
    }
  } finally {
    container.scrollTop = startTop;
  }
}
