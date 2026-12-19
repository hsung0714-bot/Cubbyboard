import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { appStore } from '../runtime/state';
import type { Controller } from '../runtime/controller';
import { searchBlocks } from '../core/query';
import type { ConversationLayout } from '../core/model';
import { LANGUAGES, THEMES, resolveTheme, type Language } from '../core/settings';
import { groupLabel } from '../core/i18n';
import { FloatingWindow } from './window/FloatingWindow';
import { Board } from './board/Board';
import { ReportForm } from './ReportForm';
import { CubbyMark } from './brand/CubbyMark';
import { useOutsideClose } from './useOutsideClose';
import { useMessages } from './useMessages';

export function App({ controller }: { controller: Controller }) {
  const m = useMessages();
  const status = useStore(appStore, (s) => s.status);
  const dark = useStore(appStore, (s) => s.dark);
  const theme = useStore(appStore, (s) => s.theme);
  const win = useStore(appStore, (s) => s.window);
  const layout = useStore(appStore, (s) => s.layout);
  const toast = useStore(appStore, (s) => s.toast);
  const scanProgress = useStore(appStore, (s) => s.scanProgress);

  // 검색: null이면 닫힘. 결과는 강조·흐림으로만 보여주고 배치는 건드리지 않는다
  const [query, setQuery] = useState<string | null>(null);
  const cursor = useRef(-1);
  const matches = useMemo(() => (layout && query ? searchBlocks(layout, query) : []), [layout, query]);
  const matchSet = useMemo(() => (query?.trim() ? new Set(matches) : null), [matches, query]);
  const [focusGroup, setFocusGroup] = useState<{ id: string; nonce: number } | null>(null);
  const [reporting, setReporting] = useState(false);
  const site = useStore(appStore, (s) => s.site);

  if (status === 'unsupported') return null;
  const count = layout ? Object.keys(layout.blocks).length : 0;
  const ready = status === 'ready';
  const canSearch = ready && !win.collapsed;

  function openSearch() {
    cursor.current = -1;
    setQuery((q) => q ?? '');
  }

  /** Enter: 맞는 블록들을 보드 순서대로 차례로 이동 (Shift+Enter는 거꾸로) */
  function jumpNextMatch(back: boolean) {
    if (!matches.length) return;
    const n = matches.length;
    cursor.current = back ? (cursor.current - 1 + n) % n : (cursor.current + 1) % n;
    void controller.jump(matches[cursor.current]!);
  }

  const search =
    query === null ? (
      <button className="bn-icon-btn" onClick={openSearch} aria-label={m.search} title={m.search}>
        <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
          <circle cx="5.5" cy="5.5" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M8.5 8.5l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    ) : (
      <span className="bn-search">
        <input
          className="bn-search-input"
          value={query}
          autoFocus
          placeholder={m.searchBlocks}
          aria-label={m.searchBlocks}
          onChange={(e) => {
            cursor.current = -1;
            setQuery(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') jumpNextMatch(e.shiftKey);
            else if (e.key === 'Escape') setQuery(null);
          }}
        />
        {query.trim() && <span className="bn-search-count">{m.searchCount(matches.length)}</span>}
        <button className="bn-icon-btn" onClick={() => setQuery(null)} aria-label={m.closeSearch} title={m.closeSearchTitle}>
          <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </span>
    );

  return (
    <div
      className="bn-root"
      lang={m.lang}
      data-theme={resolveTheme(theme, dark)}
      onKeyDown={(e) => {
        // 보드에 포커스가 있을 때만 들어온다(Shadow DOM 밖 키 입력은 여기 안 옴)
        const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable]');
        if (e.key === '/' && !typing && canSearch) {
          e.preventDefault();
          openSearch();
        }
      }}
    >
      {win.open ? (
        <FloatingWindow
          state={win}
          count={count}
          onChange={controller.setWindow}
          onClose={() => controller.setWindow({ open: false })}
          actions={
            <>
              {ready && (
                <>
                  {canSearch && search}
                  {scanProgress === null ? (
                    <button
                      className="bn-text-btn bn-scan-btn"
                      onClick={() => void controller.scanAll()}
                      title={m.loadAllTitle}
                    >
                      {m.loadAll}
                    </button>
                  ) : (
                    <>
                      <span className="bn-scan-progress" role="status">
                        <span className="bn-scan-label">{m.loading} </span>
                        {Math.round(scanProgress * 100)}%
                      </span>
                      <button className="bn-text-btn" onClick={controller.cancelScan}>
                        {m.cancel}
                      </button>
                    </>
                  )}
                </>
              )}
              <HeaderMenu controller={controller} ready={ready} onReport={() => setReporting(true)} />
            </>
          }
        >
          {win.collapsed ? (
            layout && (
              <GroupChips
                layout={layout}
                onPick={(id) => {
                  controller.setWindow({ collapsed: false });
                  setFocusGroup({ id, nonce: Date.now() });
                }}
              />
            )
          ) : reporting ? (
            <ReportForm site={site ?? location.hostname} onClose={() => setReporting(false)} />
          ) : (
            <Body
              onReport={() => setReporting(true)}
              status={status}
              controller={controller}
              matches={matchSet}
              focusGroup={focusGroup}
              onFocusGroupDone={() => setFocusGroup(null)}
            />
          )}
          {toast && <div className="bn-toast" role="status">{toast}</div>}
        </FloatingWindow>
      ) : (
        <button
          className="bn-launcher"
          onClick={() => controller.setWindow({ open: true })}
          title={m.openTitle}
          aria-label={m.openLabel(count)}
        >
          <CubbyMark size={22} />
          {layout && <LauncherBars layout={layout} />}
          <span className="bn-launcher-count">{count}</span>
        </button>
      )}
    </div>
  );
}

/** 언어 이름은 지금 언어와 상관없이 그 언어로 적어, 모르는 언어로 바뀌어도 찾아 돌아올 수 있게 한다 */
const LANGUAGE_NAME: Record<Exclude<Language, 'auto'>, string> = { ko: '한국어', en: 'English' };

function HeaderMenu({
  controller,
  ready,
  onReport,
}: {
  controller: Controller;
  ready: boolean;
  onReport: () => void;
}) {
  const m = useMessages();
  const theme = useStore(appStore, (s) => s.theme);
  const language = useStore(appStore, (s) => s.language);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClose(ref, open, () => setOpen(false));
  return (
    <div className="bn-menu-wrap" ref={ref}>
      <button
        className="bn-icon-btn bn-menu-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={m.boardMenu}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        ⋯
      </button>
      {open && (
        <div className="bn-menu" role="menu">
          <div className="bn-menu-label">{m.theme}</div>
          <div className="bn-menu-seg" role="group" aria-label={m.theme}>
            {THEMES.map((t) => (
              <button
                key={t}
                role="menuitemradio"
                aria-checked={theme === t}
                className={theme === t ? 'is-active' : undefined}
                onClick={() => controller.setSettings({ theme: t })}
              >
                {m.themes[t]}
              </button>
            ))}
          </div>
          <div className="bn-menu-label">{m.language}</div>
          <div className="bn-menu-seg" role="group" aria-label={m.language}>
            {LANGUAGES.map((l) => (
              <button
                key={l}
                role="menuitemradio"
                aria-checked={language === l}
                lang={l === 'auto' ? undefined : l}
                className={language === l ? 'is-active' : undefined}
                onClick={() => controller.setSettings({ language: l })}
              >
                {l === 'auto' ? m.languageAuto : LANGUAGE_NAME[l]}
              </button>
            ))}
          </div>
          <div className="bn-menu-sep" role="separator" />
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onReport();
            }}
          >
            {m.reportBug}
          </button>
          {ready && (
            <button
              role="menuitem"
              className="is-danger"
              onClick={() => {
                setOpen(false);
                if (confirm(m.resetConfirm)) {
                  controller.resetLayout();
                }
              }}
            >
              {m.resetBoard}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const BARS_MAX = 6;
const BAR_MAX_H = 20;
const BAR_MIN_H = 3;

/** 런처의 미니 보드: 그룹 순서대로 막대, 높이는 가장 많은 그룹 대비 블록 수 */
function LauncherBars({ layout }: { layout: ConversationLayout }) {
  const groups = layout.groups;
  const most = Math.max(1, ...groups.map((g) => g.blockIds.length));
  const height = (n: number) => (n ? Math.max(BAR_MIN_H, Math.round((BAR_MAX_H * n) / most)) : BAR_MIN_H);
  return (
    <span className="bn-launcher-bars" aria-hidden="true">
      {groups.slice(0, BARS_MAX).map((g) => (
        <span key={g.id} style={{ height: height(g.blockIds.length), background: g.color }} />
      ))}
      {groups.length > BARS_MAX && <span className="is-more" />}
    </span>
  );
}

/** 접힌 창: 그룹 칩을 누르면 펼치면서 그 그룹으로 보드를 스크롤 */
function GroupChips({ layout, onPick }: { layout: ConversationLayout; onPick: (groupId: string) => void }) {
  const m = useMessages();
  return (
    <div className="bn-group-chips">
      {layout.groups.map((g) => (
        <button
          key={g.id}
          className="bn-chip"
          style={g.color ? { ['--bn-block-color' as string]: g.color } : undefined}
          onClick={() => onPick(g.id)}
        >
          {g.color && <span className="bn-dot" />}
          <span className="bn-chip-title">{groupLabel(g, m)}</span>
          <span className="bn-num">{g.blockIds.length}</span>
        </button>
      ))}
    </div>
  );
}

type BodyProps = { status: string; controller: Controller; onReport: () => void } & Omit<
  Parameters<typeof Board>[0],
  'controller'
>;

/** 대화 주소는 생겼는데 이만큼 지나도 블록이 없으면 새로고침 안내 */
const WAITING_HINT_MS = 4000;
const reload = () => location.reload();

function Body({ status, controller, onReport, ...boardProps }: BodyProps) {
  const m = useMessages();
  const [waitedLong, setWaitedLong] = useState(false);
  useEffect(() => {
    setWaitedLong(false);
    if (status !== 'waiting') return;
    const t = setTimeout(() => setWaitedLong(true), WAITING_HINT_MS);
    return () => clearTimeout(t);
  }, [status]);

  switch (status) {
    case 'no-conversation':
      return <Empty title={m.newChat} text={m.newChatText} button={{ label: m.refresh, onClick: reload }} />;
    case 'waiting':
      return waitedLong ? (
        <Empty title={m.waitingLong} text={m.newChatText} button={{ label: m.refresh, onClick: reload }} />
      ) : (
        <Empty title={m.waiting} text={m.waitingText} />
      );
    case 'needs-scan':
      return (
        <Empty
          title={m.needsScan}
          text={m.needsScanText}
          button={{ label: m.loadAll, onClick: () => void controller.scanAll(), primary: true }}
        />
      );
    case 'not-found':
      return (
        <Empty
          title={m.notFound}
          text={m.notFoundText}
          button={{ label: m.refresh, onClick: reload }}
          action={{ label: m.report, onClick: onReport }}
        />
      );
    default:
      return <Board controller={controller} {...boardProps} />;
  }
}

function Empty({
  title,
  text,
  action,
  button,
}: {
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
  button?: { label: string; onClick: () => void; primary?: boolean };
}) {
  return (
    <div className="bn-empty">
      <div className="bn-empty-title">{title}</div>
      <div className="bn-empty-text">{text}</div>
      {(button || action) && (
        <div className="bn-empty-actions">
          {button && (
            <button className={`bn-empty-button${button.primary ? ' is-primary' : ''}`} onClick={button.onClick}>
              {button.label}
            </button>
          )}
          {action && (
            <button className="bn-empty-action" onClick={action.onClick}>
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
