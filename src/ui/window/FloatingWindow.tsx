import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { WindowMode, WindowState } from '../../core/model';
import { EDGES, resizeRect, type Edge } from './resize';

const MIN_W = 220;
const MIN_H = 140;
const EDGE = 8; // 화면 밖으로 완전히 나가지 않게 남기는 여백
const DOCK_ZONE = 16; // 창 위쪽이 화면 상단 이만큼 안으로 들어오면 도킹
const UNDOCK_PX = 40; // 도킹 띠를 이만큼 끌어내리면 떠 있는 창으로

interface Props {
  state: WindowState;
  count: number;
  onChange: (patch: Partial<WindowState>) => void;
  onClose: () => void;
  /** 헤더 오른쪽 버튼들 */
  actions?: ReactNode;
  children: ReactNode;
}

type Rect = Pick<WindowState, 'x' | 'y' | 'width' | 'height'>;

/** 화면 안에 들어오도록 위치·크기를 보정 */
function clamp(r: Rect): Rect {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(r.width, MIN_W), vw - EDGE * 2);
  const height = Math.min(Math.max(r.height, MIN_H), vh - EDGE * 2);
  const x = r.x < 0 ? vw - width - 24 : Math.min(Math.max(r.x, EDGE), vw - width - EDGE);
  const y = Math.min(Math.max(r.y, EDGE), vh - height - EDGE);
  return { x, y, width, height };
}

const clampDock = (h: number) => Math.min(Math.max(h, MIN_H), Math.round(window.innerHeight * 0.8));

export function FloatingWindow({ state, count, onChange, onClose, actions, children }: Props) {
  // 드래그 중엔 로컬 상태만 바꾸고, 손을 뗄 때 한 번 저장한다
  const [rect, setRect] = useState<Rect>(() => clamp(state));
  const [mode, setMode] = useState<WindowMode>(state.mode);
  const [dockHeight, setDockHeight] = useState(() => clampDock(state.dockHeight));
  const [dockHint, setDockHint] = useState(false);
  const live = useRef({ rect, mode, dockHeight });
  live.current = { rect, mode, dockHeight };

  useEffect(() => {
    setRect(clamp(state));
    setMode(state.mode);
    setDockHeight(clampDock(state.dockHeight));
  }, [state.x, state.y, state.width, state.height, state.mode, state.dockHeight]);

  useEffect(() => {
    const onResize = () => {
      setRect((r) => clamp(r));
      setDockHeight((h) => clampDock(h));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function startPointer(e: ReactPointerEvent, kind: 'move' | Edge) {
    if (e.button !== 0) return;
    if (kind === 'move' && (e.target as HTMLElement).closest('button, input, .bn-menu')) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const start = { px: e.clientX, py: e.clientY, ...live.current.rect };
    const startDockHeight = live.current.dockHeight;
    let docked = live.current.mode === 'docked';
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - start.px;
      const dy = ev.clientY - start.py;
      moved = true;
      if (kind !== 'move') {
        if (docked) setDockHeight(clampDock(startDockHeight + dy));
        else
          setRect(
            resizeRect(start, kind, dx, dy, {
              vw: window.innerWidth,
              vh: window.innerHeight,
              minW: MIN_W,
              minH: MIN_H,
              edge: EDGE,
            }),
          );
        return;
      }
      if (docked) {
        if (dy < UNDOCK_PX) return;
        // 띠를 끌어내림 → 떠 있는 창이 포인터 아래에서 이어서 끌린다
        docked = false;
        setMode('floating');
        Object.assign(start, { x: ev.clientX - start.width / 2, y: ev.clientY - 16, px: ev.clientX, py: ev.clientY });
        setRect(clamp(start));
        return;
      }
      const next = clamp({ ...start, x: start.x + dx, y: start.y + dy });
      setRect(next);
      setDockHint(next.y <= DOCK_ZONE);
    };
    const onUp = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      setDockHint(false);
      const { rect: r, dockHeight: h } = live.current;
      const nextMode: WindowMode = docked || (kind === 'move' && moved && r.y <= DOCK_ZONE) ? 'docked' : 'floating';
      setMode(nextMode);
      onChange({ ...r, mode: nextMode, dockHeight: h });
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  }

  const docked = mode === 'docked';
  const collapsed = state.collapsed;
  const style = docked
    ? { left: 0, right: 0, top: 0, height: collapsed ? undefined : dockHeight }
    : { left: rect.x, top: rect.y, width: rect.width, height: collapsed ? undefined : rect.height };
  const cls = ['bn-window', docked && 'is-docked', collapsed && 'is-collapsed', dockHint && 'is-dock-hint']
    .filter(Boolean)
    .join(' ');

  return (
    // tabIndex: 보드 빈 곳을 눌러도 포커스가 보드에 머물러 단축키(/)가 동작하게
    <div className={cls} style={style} role="dialog" aria-label="Cubby 보드" tabIndex={-1}>
      <div
        className="bn-header"
        onPointerDown={(e) => startPointer(e, 'move')}
        title={docked ? '아래로 끌어내리면 떠 있는 창으로' : '화면 맨 위로 끌어 올리면 위쪽에 붙어요'}
      >
        <svg className="bn-grip" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          {[3, 7, 11].map((cx) => [4, 10].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.2" />))}
        </svg>
        <span className="bn-title">Cubby</span>
        <span className="bn-count">{count}</span>
        <span className="bn-spacer" />
        {actions}
        <button
          className="bn-icon-btn"
          onClick={() => onChange({ collapsed: !collapsed })}
          aria-label={collapsed ? '펼치기' : '접기'}
          aria-expanded={!collapsed}
          title={collapsed ? '펼치기' : '접기'}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path
              d={collapsed ? 'M2.5 4.5L6 8l3.5-3.5' : 'M2.5 7.5L6 4l3.5 3.5'}
              stroke="currentColor"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button className="bn-icon-btn" onClick={onClose} aria-label="닫기 (Alt+B로 다시 열기)" title="닫기 (Alt+B)">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="bn-content">{children}</div>
      {/* 보이지 않는 크기 조절 손잡이: 떠 있는 창은 8방향, 도킹 띠는 아래 변만 */}
      {!collapsed &&
        (docked ? (['s'] as Edge[]) : EDGES).map((edge) => (
          <div
            key={edge}
            className={`bn-resize bn-resize-${edge}`}
            onPointerDown={(e) => startPointer(e, edge)}
            aria-hidden="true"
          />
        ))}
    </div>
  );
}
