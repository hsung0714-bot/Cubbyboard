import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { WindowMode, WindowState } from '../../core/model';
import { EDGES, resizeRect, type Edge } from './resize';
import { EDGE, MIN_H, MIN_W, dockPx, fitRect, rectFor, toRatio, type Rect } from '../../core/window';
import { CubbyMark } from '../brand/CubbyMark';
import { useMessages } from '../useMessages';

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

const viewport = () => ({ vw: window.innerWidth, vh: window.innerHeight });
const fit = (r: Rect) => fitRect(r, window.innerWidth, window.innerHeight);
const clampDock = (h: number) => dockPx(h / window.innerHeight, window.innerHeight);

export function FloatingWindow({ state, count, onChange, onClose, actions, children }: Props) {
  const m = useMessages();
  // 저장은 화면 대비 비율. 그릴 때와 브라우저 크기가 바뀔 때 지금 화면 px로 다시 계산한다
  const [vp, setVp] = useState(viewport);
  // 드래그 중엔 로컬 상태(px)만 바꾸고, 손을 뗄 때 그 시점 비율로 한 번 저장한다
  const [rect, setRect] = useState<Rect>(() => rectFor(state.rect, vp.vw, vp.vh));
  const [mode, setMode] = useState<WindowMode>(state.mode);
  const [dockHeight, setDockHeight] = useState(() => dockPx(state.dockH, vp.vh));
  const [dockHint, setDockHint] = useState(false);
  const live = useRef({ rect, mode, dockHeight });
  live.current = { rect, mode, dockHeight };

  useEffect(() => {
    setRect(rectFor(state.rect, vp.vw, vp.vh));
    setMode(state.mode);
    setDockHeight(dockPx(state.dockH, vp.vh));
  }, [state.rect, state.mode, state.dockH, vp]);

  useEffect(() => {
    let frame = 0;
    const onResize = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setVp(viewport());
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frame);
    };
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
        setRect(fit(start));
        return;
      }
      const next = fit({ ...start, x: start.x + dx, y: start.y + dy });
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
      if (!moved) return;
      const { vw, vh } = viewport();
      onChange({ rect: toRatio(r, vw, vh), mode: nextMode, dockH: h / vh });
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
    <div className={cls} style={style} role="dialog" aria-label={m.boardLabel} tabIndex={-1}>
      <div
        className="bn-header"
        onPointerDown={(e) => startPointer(e, 'move')}
        title={docked ? m.undockHint : m.dockHint}
      >
        <CubbyMark size={18} />
        <span className="bn-title">Cubby</span>
        <span className="bn-count">{count}</span>
        <span className="bn-spacer" />
        {actions}
        <button
          className="bn-icon-btn"
          onClick={() => onChange({ collapsed: !collapsed })}
          aria-label={collapsed ? m.expand : m.collapse}
          aria-expanded={!collapsed}
          title={collapsed ? m.expand : m.collapse}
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
        <button className="bn-icon-btn" onClick={onClose} aria-label={m.closeLabel} title={m.closeTitle}>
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
