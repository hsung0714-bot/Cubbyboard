import type { ContentScriptContext } from 'wxt/utils/content-script-context';
import { browser } from 'wxt/browser';
import { pickAdapter, type SiteAdapter } from '../adapters';
import { mergeRuns, splitRuns } from '../core/merge';
import { createLayout, layoutKey, type ConversationLayout, type WindowState } from '../core/model';
import { decideSync } from '../core/switch';
import { forgetPositions, reorderByPos } from '../core/layout-ops';
import { appStore, currentMessages, showToast } from './state';
import type { Settings } from '../core/settings';
import {
  flushSaves,
  loadLayout,
  loadSettings,
  loadWindow,
  onLayoutChanged,
  onSettingsChanged,
  saveLayout,
  saveSettings,
  saveWindow,
  storageAlive,
} from './storage';
import { watchTheme } from './theme';
import { jumpTo, scrollSettled } from './jumper';
import { scanAll } from './scanner';
import { createSpy } from './spy';

const SYNC_INTERVAL = 200;
const NOT_FOUND_AFTER = 10_000;
/** 대화 전환 뒤 이전 대화 화면이 남아 있을 때 기다리는 최대 시간 */
const SETTLE_MAX = 3000;
/** 이동 중 이 입력이 오면 사용자가 직접 스크롤하는 것으로 보고 이동을 취소한다 */
const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown'] as const;
/** 보드 Shadow DOM 호스트 (entrypoints/content의 createShadowRootUi name) */
const BOARD_HOST = 'cubby-board';
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

export interface Controller {
  start(): Promise<void>;
  jump(blockId: string): Promise<void>;
  setWindow(patch: Partial<WindowState>): void;
  setSettings(patch: Partial<Settings>): void;
  toggleWindow(): void;
  /** UI는 이것만 통해 배치를 바꾼다 (상태 반영 + 저장) */
  updateLayout(fn: (layout: ConversationLayout) => ConversationLayout): void;
  /** 대화 전체를 훑어 숨은 질문까지 불러온다 */
  scanAll(): Promise<void>;
  cancelScan(): void;
  /** 현재 대화 배치를 새로 만들고 다시 수집 (오염된 데이터 정리용) */
  resetLayout(): void;
}

/** 채팅을 직접 스크롤하는 입력인지 (보드 안 조작·입력창 타이핑은 제외) */
function isChatScrollInput(e: Event, container: HTMLElement | null): boolean {
  const origin = e.composedPath()[0] as Element | undefined;
  if (!(origin instanceof Element) || origin.closest(BOARD_HOST)) return false;
  if (e instanceof KeyboardEvent) {
    return SCROLL_KEYS.has(e.key) && !origin.closest('input, textarea, [contenteditable=""], [contenteditable="true"]');
  }
  // 문서 전체가 스크롤되는 사이트면 어디서 굴려도 채팅 스크롤
  return !container || container === document.scrollingElement || container.contains(origin);
}

/**
 * runtime의 중심. 대화 전환을 감지하고, DOM 변경 때마다 core의 병합 함수를 돌려
 * 결과를 상태(appStore)와 저장소에 반영한다.
 */
export function createController(ctx: ContentScriptContext): Controller {
  const adapter: SiteAdapter | null = pickAdapter(new URL(location.href));
  let conversationId: string | null = null;
  let syncTimer: ReturnType<typeof setTimeout> | undefined;
  let notFoundTimer: ReturnType<typeof setTimeout> | undefined;
  let observer: MutationObserver | null = null;
  let jumpSignal = { cancelled: false };
  let scanSignal = { cancelled: false };
  let loadToken = 0;
  // 전체 불러오기가 맨 위에서 예전 턴 로딩을 기다리는 동안엔 병합하지 않는다(위치가 계속 밀려 순서가 틀어짐)
  let holdSync = false;
  // 저장된 보드가 없는 대화는 자동으로 모으지 않고 사용자가 '전체 불러오기'를 누를 때까지 기다린다
  let autoMerge = false;
  // 새 대화 화면(대화 ID 없음)에서 넘어왔는지: 첫 질문을 보낸 새 대화는 바로 모은다
  let fromNewChat = false;
  // 정착 대기: 직전 대화의 블록 ID와 대기 마감 시각
  let settle: { prevIds: Set<string>; until: number } | null = null;
  // 블록을 눌러 이동하는 동안엔 스파이를 멈추고 목적지만 강조한다(지나가는 질문이 차례로 강조되지 않게)
  let spyPaused = false;
  const spy = createSpy((spyId) => {
    if (!spyPaused && appStore.getState().spyId !== spyId) appStore.setState({ spyId });
  });

  const getLayout = () => appStore.getState().layout;

  function setLayout(layout: ConversationLayout, persist: boolean) {
    appStore.setState({ layout });
    if (persist) saveLayout(layout);
  }

  // ---------- 동기화 ----------

  // 디바운스가 아니라 스로틀: 계속 스크롤하는 동안에도 일정 간격으로 동기화해야
  // 가상화로 잠깐 그려졌다 사라지는 질문을 놓치지 않는다
  function scheduleSync() {
    if (syncTimer !== undefined) return;
    syncTimer = setTimeout(() => {
      syncTimer = undefined;
      sync();
    }, SYNC_INTERVAL);
  }

  /** 지금 렌더링된 질문을 병합하고, 그 ID들을 돌려준다 */
  function sync(): string[] {
    if (!adapter) return [];
    // 새 대화(/new)처럼 배치가 없는 상태에서도 주소 변경을 놓치지 않게 먼저 확인
    if (adapter.getConversationId(new URL(location.href)) !== conversationId) {
      void onLocation();
      return [];
    }
    if (holdSync) return [];
    const layout = getLayout();
    if (!layout) return [];
    const rendered = adapter.getRenderedQuestions();
    if (rendered.length === 0) return [];

    if (settle && Date.now() > settle.until) settle = null;
    const decision = decideSync(
      adapter.getConversationId(new URL(location.href)),
      layout.conversationId,
      rendered.map((q) => q.id),
      settle?.prevIds ?? null,
    );
    if (decision === 'switch') {
      void onLocation(); // wxt:locationchange보다 먼저 알아챈 대화 전환
      return [];
    }
    if (decision === 'wait') {
      scheduleSync(); // 화면이 바뀌면 MutationObserver가 다시 부르지만, 마감 뒤에도 진행되게
      return [];
    }
    settle = null;

    clearTimeout(notFoundTimer);
    if (!autoMerge) {
      // 새 대화에서 첫 질문을 보낸 경우만 예외(질문 1개). 그 외엔 사용자가 불러올 때까지 기다린다
      if (fromNewChat && rendered.length === 1) autoMerge = true;
      else {
        appStore.setState({ status: 'needs-scan', renderedIds: [] });
        return [];
      }
    }
    const merged = mergeRuns(layout, splitRuns(rendered), Date.now());

    appStore.setState({ status: 'ready', renderedIds: rendered.map((q) => q.id) });
    if (merged.changed) setLayout({ ...merged.layout, updatedAt: Date.now() }, true);
    spy.track(rendered);
    spy.update();
    return rendered.map((q) => q.id);
  }

  // ---------- 대화 전환 ----------

  /**
   * url: wxt:locationchange가 준 새 주소. Navigation API의 navigate 이벤트는 주소가 바뀌기 "전"에 와서
   * 그때 location.href를 읽으면 아직 이전 주소다(새 대화에서 첫 질문 뒤 블록이 안 생기던 원인).
   */
  async function onLocation(url = new URL(location.href)) {
    if (!adapter) return;
    const id = adapter.getConversationId(url);
    if (id === conversationId) return;

    flushSaves();
    jumpSignal.cancelled = true;
    scanSignal.cancelled = true;
    conversationId = id;
    const prev = getLayout();
    settle = prev ? { prevIds: new Set(Object.keys(prev.blocks)), until: Date.now() + SETTLE_MAX } : null;
    clearTimeout(notFoundTimer);

    if (!id) {
      fromNewChat = true;
      appStore.setState({ status: 'no-conversation', layout: null, renderedIds: [] });
      return;
    }

    const token = ++loadToken;
    appStore.setState({ status: 'waiting', layout: null, renderedIds: [], spyId: null });
    if (!storageAlive()) return;
    const layout = await loadLayout(adapter.site, id);
    if (token !== loadToken) return; // 그사이 다른 대화로 이동함
    autoMerge = Object.keys(layout.blocks).length > 0;
    if (autoMerge) fromNewChat = false;
    appStore.setState({ layout });
    sync();

    notFoundTimer = setTimeout(() => {
      if (appStore.getState().status === 'waiting') appStore.setState({ status: 'not-found' });
    }, NOT_FOUND_AFTER);
  }

  // ---------- 공개 API ----------

  const api: Controller = {
    async start() {
      const [win, settings] = await Promise.all([loadWindow(), loadSettings()]);
      appStore.setState({ site: adapter?.site ?? null, window: win, ...settings });
      if (!adapter) {
        appStore.setState({ status: 'unsupported' });
        return;
      }

      const stopTheme = watchTheme((dark) => appStore.setState({ dark }));
      ctx.onInvalidated(stopTheme);
      ctx.onInvalidated(onSettingsChanged((s) => appStore.setState(s)));

      // 새 질문, 스트리밍, 가상화로 인한 렌더링 변화 전부 여기로 들어온다
      observer = new MutationObserver(scheduleSync);
      observer.observe(document.body, { childList: true, subtree: true });
      ctx.onInvalidated(() => observer?.disconnect());
      ctx.onInvalidated(spy.stop);

      // 스크롤만 해도 Claude는 렌더링이 바뀌지만, 위치(approxPos) 갱신을 위해 스크롤도 본다
      ctx.addEventListener(window, 'scroll', scheduleSync, { capture: true, passive: true });
      // SPA 이동 감지는 이중으로: wxt:locationchange(폴링이라 늦을 수 있음) + popstate + sync 안의 주소 확인
      ctx.addEventListener(window, 'wxt:locationchange', (e) => void onLocation(e.newUrl));
      ctx.addEventListener(window, 'popstate', () => void onLocation());
      ctx.addEventListener(window, 'pagehide', flushSaves);

      // 다른 탭에서 같은 대화를 바꾼 경우: 더 최신이면 반영
      const stopSync = onLayoutChanged((key, value) => {
        const current = getLayout();
        if (!current || !value || key !== layoutKey(current.site, current.conversationId)) return;
        if (value.updatedAt > current.updatedAt) setLayout(value, false);
      });
      ctx.onInvalidated(stopSync);

      // 툴바 아이콘·단축키
      const onMessage = (msg: unknown) => {
        if ((msg as { type?: string })?.type === 'toggle-board') api.toggleWindow();
      };
      browser.runtime.onMessage.addListener(onMessage);
      ctx.onInvalidated(() => browser.runtime.onMessage.removeListener(onMessage));

      await onLocation();
    },

    async jump(blockId) {
      if (!adapter || appStore.getState().scanProgress !== null) return; // 스캔 중엔 이동 금지
      jumpSignal.cancelled = true; // 이전 이동 취소 (다른 블록을 누른 경우)
      const signal: { cancelled: boolean } = (jumpSignal = { cancelled: false });
      spyPaused = true;
      appStore.setState({ jumpingId: blockId, spyId: blockId });

      // 이동 중 사용자가 직접 스크롤하면 이동을 멈추고 바로 스파이를 돌려준다
      let userCancelled = false;
      const onUserScroll = (e: Event) => {
        if (!isChatScrollInput(e, adapter.getScrollContainer())) return;
        signal.cancelled = true;
        userCancelled = true;
        finish();
      };
      const stopWatch = () => USER_SCROLL_EVENTS.forEach((t) => window.removeEventListener(t, onUserScroll, true));
      USER_SCROLL_EVENTS.forEach((t) => window.addEventListener(t, onUserScroll, { capture: true, passive: true }));

      let finished = false;
      /** 이동 종료(성공·실패·취소 공통). 다음 이동이 이미 시작됐으면 그쪽에 맡긴다 */
      function finish(keepTarget = false) {
        if (finished) return;
        finished = true;
        stopWatch();
        if (signal !== jumpSignal) return;
        appStore.setState({ jumpingId: null });
        spyPaused = false;
        // 목적지에 도착했으면 다음 스크롤 전까지 목적지 강조를 유지(재개 직후 옆 질문으로 튀지 않게)
        if (!keepTarget) spy.update();
      }

      const result = await jumpTo(adapter, getLayout, blockId, signal);
      if (signal.cancelled) {
        if (!userCancelled) finish(); // 다른 블록 클릭·대화 전환·스캔이면 finish가 알아서 넘긴다
        return;
      }
      await scrollSettled(adapter.getScrollContainer());
      finish(result === 'found' && !userCancelled);
      if (userCancelled) return;
      if (result === 'gone') {
        const layout = getLayout();
        const block = layout?.blocks[blockId];
        if (layout && block) {
          setLayout({ ...layout, blocks: { ...layout.blocks, [blockId]: { ...block, missing: true } }, updatedAt: Date.now() }, true);
        }
        showToast(currentMessages().toastGone);
      } else if (result === 'timeout') {
        showToast(currentMessages().toastJumpTimeout);
      }
    },

    setWindow(patch) {
      const next = { ...appStore.getState().window, ...patch };
      appStore.setState({ window: next });
      saveWindow(next);
    },

    setSettings(patch) {
      appStore.setState(patch);
      const { theme, language } = appStore.getState();
      saveSettings({ theme, language });
    },

    toggleWindow() {
      api.setWindow({ open: !appStore.getState().window.open });
    },

    updateLayout(fn) {
      const layout = getLayout();
      if (!layout) return;
      const next = fn(layout);
      if (next !== layout) setLayout(next, true);
    },

    async scanAll() {
      if (!adapter || !getLayout() || appStore.getState().scanProgress !== null) return;
      jumpSignal.cancelled = true;
      const signal = (scanSignal = { cancelled: false });
      appStore.setState({ scanProgress: 0, jumpingId: null });
      holdSync = true;
      autoMerge = true;
      fromNewChat = false;
      try {
        const { completed, seen } = await scanAll(
          adapter,
          sync,
          (p) => appStore.setState({ scanProgress: p }),
          signal,
          () => {
            holdSync = false;
            api.updateLayout(forgetPositions);
          },
        );
        if (signal.cancelled) return;
        // 아무것도 못 봤으면 화면 구조 문제일 수 있으니 전부 missing으로 만들지 않는다
        if (!completed || seen.size === 0) {
          showToast(currentMessages().toastScanFailed);
          return;
        }
        api.updateLayout((l) => {
          const blocks = { ...l.blocks };
          for (const b of Object.values(blocks)) if (!seen.has(b.id) && !b.missing) blocks[b.id] = { ...b, missing: true };
          return reorderByPos({ ...l, blocks, lastFullScanAt: Date.now(), updatedAt: Date.now() }, seen);
        });
        showToast(currentMessages().toastScanDone(seen.size));
      } finally {
        holdSync = false;
        if (signal === scanSignal) appStore.setState({ scanProgress: null });
      }
    },

    cancelScan() {
      scanSignal.cancelled = true;
    },

    resetLayout() {
      const layout = getLayout();
      if (!adapter || !layout) return;
      jumpSignal.cancelled = true;
      scanSignal.cancelled = true;
      setLayout(createLayout(layout.site, layout.conversationId, Date.now()), true);
      autoMerge = false;
      sync();
      showToast(currentMessages().toastReset);
    },
  };

  return api;
}
