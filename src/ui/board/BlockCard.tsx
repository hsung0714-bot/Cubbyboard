import { useEffect, useRef, useState, type HTMLAttributes, type MouseEvent, type Ref } from 'react';
import type { BlockMeta } from '../../core/model';
import { useOutsideClose } from '../useOutsideClose';
import { RenameInput } from '../RenameInput';
import { ColorSwatches } from '../ColorSwatches';
import { useMessages } from '../useMessages';

/** 한 번 클릭을 이동으로 확정하기까지 기다리는 시간 (그 안에 두 번째 클릭이 오면 제목 수정) */
const DOUBLE_CLICK_MS = 250;

export interface BlockActions {
  rename: (title: string) => void;
  setColor: (color: string | undefined) => void;
  togglePin: () => void;
}

interface Props extends HTMLAttributes<HTMLDivElement> {
  block: BlockMeta;
  number: number;
  /** 지금 채팅 화면(DOM)에 그려져 있는지 */
  onScreen: boolean;
  jumping: boolean;
  /** 드래그 중인 원본 자리 */
  placeholder?: boolean;
  /** 스크롤 스파이: 채팅 화면 중앙의 질문 */
  spy?: boolean;
  /** 검색 결과: true 강조, false 흐리게, undefined 검색 안 함 */
  match?: boolean;
  onJump?: () => void;
  /** 없으면 메뉴 없는 정적 카드(드래그 미리보기) */
  actions?: BlockActions;
  ref?: Ref<HTMLDivElement>;
}

export function BlockCard({
  block,
  number,
  onScreen,
  jumping,
  placeholder,
  spy,
  match,
  onJump,
  actions,
  className,
  style,
  ...rest
}: Props) {
  const m = useMessages();
  const [open, setOpen] = useState<'menu' | 'original' | null>(null);
  const [renaming, setRenaming] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useOutsideClose(wrapRef, open !== null, () => setOpen(null));

  const clickTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clickTimer.current), []);
  const startRename = () => {
    clearTimeout(clickTimer.current);
    setOpen(null);
    setRenaming(true);
  };
  // 한 번 클릭은 잠깐 기다렸다 이동, 더블클릭이면 이동하지 않고 제목 수정
  const onCardClick = (e: MouseEvent) => {
    if (renaming || !onJump) return;
    clearTimeout(clickTimer.current);
    if (!actions) return onJump();
    if (e.detail >= 2) return startRename();
    clickTimer.current = setTimeout(onJump, DOUBLE_CLICK_MS);
  };

  const title = block.customTitle || block.preview || m.emptyQuestion;
  const cls = [
    'bn-block',
    block.missing && 'is-missing',
    jumping && 'is-jumping',
    onScreen && 'is-on-screen',
    placeholder && 'is-placeholder',
    spy && 'is-spy',
    match === true && 'is-match',
    match === false && 'is-dim',
    block.color && 'has-color',
    open && 'is-menu-open',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const pick = (fn: () => void) => () => {
    setOpen(null);
    fn();
  };
  // 메뉴·입력창 안의 조작이 드래그·이동으로 번지지 않게
  const stop = { onPointerDown: (e: { stopPropagation(): void }) => e.stopPropagation(), onClick: (e: { stopPropagation(): void }) => e.stopPropagation() };

  return (
    <div
      {...rest}
      className={cls}
      data-block-id={block.id}
      style={{ ...style, ...(block.color ? { ['--bn-block-color' as string]: block.color } : null) }}
      title={
        open || renaming
          ? undefined
          : block.missing
            ? m.missingTitle
            : block.customTitle
              ? m.originalTitle(block.preview)
              : block.preview
      }
      onClick={onCardClick}
      onKeyDown={(e) => {
        if (!renaming && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
          e.preventDefault();
          onJump?.();
        }
      }}
      onContextMenu={
        actions &&
        ((e) => {
          // 사이트 기본 우클릭 메뉴 대신 블록 메뉴
          e.preventDefault();
          e.stopPropagation();
          setOpen('menu');
        })
      }
    >
      <span className="bn-block-meta">
        <span className="bn-dot" />
        {number > 0 && <span className="bn-num">{number}</span>}
        {block.pinned && (
          <span className="bn-pin-mark" aria-label={m.pinned}>
            ★
          </span>
        )}
        {block.customTitle && (
          <span className="bn-renamed-mark" aria-label={m.renamedMark}>
            ✎
          </span>
        )}
        {block.missing && <span className="bn-missing-label">{m.missing}</span>}
      </span>
      {renaming ? (
        <span {...stop}>
          <RenameInput
            className="bn-rename bn-block-rename"
            label={m.blockName}
            initial={block.customTitle ?? block.preview}
            onDone={(name) => {
              setRenaming(false);
              // 빈 값이거나 원래 질문 그대로면 customTitle을 지운다
              if (name !== null) actions?.rename(name.trim() === block.preview ? '' : name);
            }}
          />
        </span>
      ) : (
        <span className="bn-block-title">{title}</span>
      )}

      {actions && (
        <div className="bn-block-menu-wrap" ref={wrapRef} {...stop}>
          <button className="bn-icon-btn bn-block-more" aria-label={m.editTitle} title={m.editTitleHint} onClick={startRename}>
            <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M8.5 1.5l2 2L4 10H2V8z"
                stroke="currentColor"
                strokeWidth="1.3"
                fill="none"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            className="bn-icon-btn bn-block-more"
            aria-label={m.blockMenu}
            aria-haspopup="menu"
            aria-expanded={open === 'menu'}
            onClick={() => setOpen((o) => (o === 'menu' ? null : 'menu'))}
          >
            ⋯
          </button>
          {open === 'menu' && (
            <div className="bn-menu" role="menu">
              <button role="menuitem" onClick={startRename}>
                {m.rename}
              </button>
              <ColorSwatches value={block.color} onPick={(c) => pick(() => actions.setColor(c))()} />
              <button role="menuitem" onClick={pick(actions.togglePin)}>
                {block.pinned ? m.unpin : m.pin}
              </button>
              {block.customTitle && (
                <button role="menuitem" onClick={() => setOpen('original')}>
                  {m.showOriginal}
                </button>
              )}
            </div>
          )}
          {open === 'original' && (
            <div className="bn-tooltip" role="tooltip">
              {block.preview || m.emptyQuestion}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
