import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import type { WindowState } from '../../core/model';

const MIN_W = 220;
const MIN_H = 140;
const EDGE = 8; // 화면 밖으로 완전히 나가지 않게 남기는 여백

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

export function FloatingWindow({ state, count, onChange, onClose, actions, children }: Props) {
  // 드래그 중엔 로컬 상태만 바꾸고, 손을 뗄 때 한 번 저장한다
  const [rect, setRect] = useState<Rect>(() => clamp(state));
  const rectRef = useRef(rect);
  rectRef.current = rect;

  useEffect(() => setRect(clamp(state)), [state.x, state.y, state.width, state.height]);

  useEffect(() => {
    const onResize = () => setRect((r) => clamp(r));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function startPointer(e: ReactPointerEvent, kind: 'move' | 'resize') {
    if (e.button !== 0) return;
    if (kind === 'move' && (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const start = { px: e.clientX, py: e.clientY, ...rectRef.current };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - start.px;
      const dy = ev.clientY - start.py;
      setRect(
        clamp(
          kind === 'move'
            ? { ...start, x: start.x + dx, y: start.y + dy }
            : { ...start, width: start.width + dx, height: start.height + dy },
        ),
      );
    };
    const onUp = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      onChange({ ...rectRef.current });
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  }

  return (
    <div
      className="bn-window"
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      role="dialog"
      aria-label="Cubby 보드"
    >
      <div className="bn-header" onPointerDown={(e) => startPointer(e, 'move')}>
        <svg className="bn-grip" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          {[3, 7, 11].map((cx) => [4, 10].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.2" />))}
        </svg>
        <span className="bn-title">Cubby</span>
        <span className="bn-count">{count}</span>
        <span className="bn-spacer" />
        {actions}
        <button className="bn-icon-btn" onClick={onClose} aria-label="닫기 (Alt+B로 다시 열기)" title="닫기 (Alt+B)">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="bn-content">{children}</div>
      <div className="bn-resize" onPointerDown={(e) => startPointer(e, 'resize')} aria-hidden="true" />
    </div>
  );
}
