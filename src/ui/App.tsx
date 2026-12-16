import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { appStore } from '../runtime/state';
import type { Controller } from '../runtime/controller';
import { searchBlocks } from '../core/query';
import type { ConversationLayout } from '../core/model';
import { THEMES, resolveTheme, type Theme } from '../core/settings';
import { FloatingWindow } from './window/FloatingWindow';
import { Board } from './board/Board';
import { ReportForm } from './ReportForm';
import { CubbyMark } from './brand/CubbyMark';
import { useOutsideClose } from './useOutsideClose';

export function App({ controller }: { controller: Controller }) {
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
      <button className="bn-icon-btn" onClick={openSearch} aria-label="검색 (/)" title="검색 (/)">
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
          placeholder="블록 검색"
          aria-label="블록 검색"
          onChange={(e) => {
            cursor.current = -1;
            setQuery(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') jumpNextMatch(e.shiftKey);
            else if (e.key === 'Escape') setQuery(null);
          }}
        />
        {query.trim() && <span className="bn-search-count">{matches.length}개</span>}
        <button className="bn-icon-btn" onClick={() => setQuery(null)} aria-label="검색 닫기" title="검색 닫기 (Esc)">
          <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </span>
    );

  return (
    <div
      className="bn-root"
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
                      title="대화를 끝까지 훑어 모든 질문을 불러와요"
                    >
                      전체 불러오기
                    </button>
                  ) : (
                    <>
                      <span className="bn-scan-progress" role="status">
                        <span className="bn-scan-label">불러오는 중 </span>
                        {Math.round(scanProgress * 100)}%
                      </span>
                      <button className="bn-text-btn" onClick={controller.cancelScan}>
                        취소
                      </button>
                    </>
                  )}
                </>
              )}
              <HeaderMenu controller={controller} ready={ready} theme={theme} onReport={() => setReporting(true)} />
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
          title="Cubby 열기 (Alt+B)"
          aria-label={`Cubby 열기, 질문 ${count}개`}
        >
          <CubbyMark size={22} />
          {layout && <LauncherBars layout={layout} />}
          <span className="bn-launcher-count">{count}</span>
        </button>
      )}
    </div>
  );
}

const THEME_LABEL: Record<Theme, string> = { auto: '자동', light: '라이트', dark: '다크' };

function HeaderMenu({
  controller,
  ready,
  theme,
  onReport,
}: {
  controller: Controller;
  ready: boolean;
  theme: Theme;
  onReport: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClose(ref, open, () => setOpen(false));
  return (
    <div className="bn-menu-wrap" ref={ref}>
      <button
        className="bn-icon-btn bn-menu-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="보드 메뉴"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        ⋯
      </button>
      {open && (
        <div className="bn-menu" role="menu">
          <div className="bn-menu-label">테마</div>
          <div className="bn-menu-seg" role="group" aria-label="테마">
            {THEMES.map((t) => (
              <button
                key={t}
                role="menuitemradio"
                aria-checked={theme === t}
                className={theme === t ? 'is-active' : undefined}
                onClick={() => controller.setTheme(t)}
              >
                {THEME_LABEL[t]}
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
            버그 제보
          </button>
          {ready && (
            <button
              role="menuitem"
              className="is-danger"
              onClick={() => {
                setOpen(false);
                if (confirm('이 대화의 보드를 초기화할까요?\n그룹·이름·색·핀이 모두 지워져요. 질문은 전체 불러오기로 다시 모을 수 있어요.')) {
                  controller.resetLayout();
                }
              }}
            >
              이 대화 보드 초기화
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
          <span className="bn-chip-title">{g.name}</span>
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

const NEW_CHAT_TEXT = '질문을 보내면 블록이 생겨요. 블록이 나타나지 않으면 새로고침해 주세요.';
/** 대화 주소는 생겼는데 이만큼 지나도 블록이 없으면 새로고침 안내 */
const WAITING_HINT_MS = 4000;
const reload = () => location.reload();

function Body({ status, controller, onReport, ...boardProps }: BodyProps) {
  const [waitedLong, setWaitedLong] = useState(false);
  useEffect(() => {
    setWaitedLong(false);
    if (status !== 'waiting') return;
    const t = setTimeout(() => setWaitedLong(true), WAITING_HINT_MS);
    return () => clearTimeout(t);
  }, [status]);

  switch (status) {
    case 'no-conversation':
      return <Empty title="새 대화" text={NEW_CHAT_TEXT} button={{ label: '새로고침', onClick: reload }} />;
    case 'waiting':
      return waitedLong ? (
        <Empty title="블록을 기다리는 중…" text={NEW_CHAT_TEXT} button={{ label: '새로고침', onClick: reload }} />
      ) : (
        <Empty title="질문을 찾는 중…" text="대화가 로딩되면 블록이 나타나요." />
      );
    case 'needs-scan':
      return (
        <Empty
          title="아직 불러온 질문이 없어요"
          text="전체 불러오기를 누르면 이 대화의 질문을 모두 블록으로 모아요."
          button={{ label: '전체 불러오기', onClick: () => void controller.scanAll(), primary: true }}
        />
      );
    case 'not-found':
      return (
        <Empty
          title="질문을 찾지 못했어요"
          text="새로고침해도 그대로면 사이트 구조가 바뀐 것 같아요. 알려주시면 빠르게 고칠게요."
          button={{ label: '새로고침', onClick: reload }}
          action={{ label: '제보하기', onClick: onReport }}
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
