import { browser } from 'wxt/browser';
import {
  createLayout,
  layoutKey,
  type ConversationLayout,
  type SiteId,
  type WindowState,
} from '../core/model';
import { migrateWindow } from '../core/window';
import { normalizeLanes } from '../core/lanes';
import { parseSettings, type Settings } from '../core/settings';
import { currentMessages, showToast } from './state';

const WINDOW_KEY = 'window';
const SETTINGS_KEY = 'settings';
const SAVE_DELAY = 500;

/** 확장이 업데이트·새로고침되면 이미 열려 있던 탭의 옛 스크립트는 storage를 잃는다. 그때는 새로고침을 안내하고 false */
export function storageAlive(): boolean {
  if (browser.storage?.local) return true;
  showToast(currentMessages().toastUpdated, 6000);
  return false;
}

function write(key: string, value: unknown) {
  if (storageAlive()) void browser.storage.local.set({ [key]: value });
}

export async function loadLayout(site: SiteId, conversationId: string): Promise<ConversationLayout> {
  const key = layoutKey(site, conversationId);
  const got = await browser.storage.local.get(key);
  const saved = got[key] as ConversationLayout | undefined;
  // lanes가 없는 예전 배치는 그룹 하나 = 레인 하나로, 손상된 lanes는 복구
  return saved?.version === 1 ? normalizeLanes(saved) : createLayout(site, conversationId, Date.now());
}

const pending = new Map<string, { timer: ReturnType<typeof setTimeout>; value: unknown }>();

/** 같은 키에 대한 연속 저장은 0.5초 디바운스 */
function saveDebounced(key: string, value: unknown) {
  const prev = pending.get(key);
  if (prev) clearTimeout(prev.timer);
  const timer = setTimeout(() => {
    pending.delete(key);
    write(key, value);
  }, SAVE_DELAY);
  pending.set(key, { timer, value });
}

/** 페이지를 떠나기 전 등 즉시 저장이 필요할 때 */
export function flushSaves() {
  for (const [key, { timer, value }] of pending) {
    clearTimeout(timer);
    write(key, value);
  }
  pending.clear();
}

export function saveLayout(layout: ConversationLayout) {
  saveDebounced(layoutKey(layout.site, layout.conversationId), layout);
}

export async function loadWindow(): Promise<WindowState> {
  const got = await browser.storage.local.get(WINDOW_KEY);
  const { state, migrated } = migrateWindow(got[WINDOW_KEY], window.innerWidth, window.innerHeight);
  // 예전 px 형식은 한 번만 비율로 바꿔 저장
  if (migrated) void browser.storage.local.set({ [WINDOW_KEY]: state });
  return state.mode === 'docked' ? state : { ...state, mode: 'floating' };
}

export function saveWindow(state: WindowState) {
  saveDebounced(WINDOW_KEY, state);
}

export async function loadSettings(): Promise<Settings> {
  const got = await browser.storage.local.get(SETTINGS_KEY);
  return parseSettings(got[SETTINGS_KEY]);
}

export function saveSettings(settings: Settings) {
  saveDebounced(SETTINGS_KEY, settings);
}

/** 다른 탭에서 전역 설정을 바꿨을 때 */
export function onSettingsChanged(cb: (settings: Settings) => void) {
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local' && SETTINGS_KEY in changes) cb(parseSettings(changes[SETTINGS_KEY]!.newValue));
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage?.onChanged.removeListener(listener);
}

/** 다른 탭에서 같은 대화 배치를 바꿨을 때 */
export function onLayoutChanged(cb: (key: string, value: ConversationLayout | undefined) => void) {
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area !== 'local') return;
    for (const [key, change] of Object.entries(changes)) {
      const value = change.newValue as ConversationLayout | undefined;
      if (key.startsWith('layout:')) cb(key, value?.version === 1 ? normalizeLanes(value) : value);
    }
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage?.onChanged.removeListener(listener);
}
